// Checks the store's rules against a local Supabase. Start one with `supabase start`,
// then: SUPABASE_SERVICE_ROLE_KEY=… npm test. Skipped when that key isn't set.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = 'http://127.0.0.1:54321';
const key = process.env.SUPABASE_ANON_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
const options = { auth: { persistSession: false } };
const address = { full_name: 'Test Buyer', phone: '0803 123 4567', state: 'Lagos', city: 'Yaba', street: '1 Test Road' };

test('store rules', { skip: !service && 'needs a local Supabase' }, async (t) => {
  const admin = createClient(url, service!, options);
  const visitor = createClient(url, key, options);
  const member = async (name: string) => {
    const email = `${name}-${crypto.randomUUID()}@example.com`, password = crypto.randomUUID();
    const made = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    t.after(() => admin.auth.admin.deleteUser(made.data.user!.id));
    const client = createClient(url, key, options);
    assert.equal((await client.auth.signInWithPassword({ email, password })).error, null);
    return { client, id: made.data.user!.id };
  };
  const [a, b] = await Promise.all([member('a'), member('b')]);
  const { data: hoodie } = await a.client.from('variants').select('id, stock, products!inner(slug, price)').eq('size', 'M').eq('products.slug', 'own-pace-tee').single();
  const order = (items: unknown, to: object = address, who = a.client) => who.rpc('place_order', { p_items: items, p_address: to, p_note: '', p_save: true });
  const says = async (promise: PromiseLike<{ error: { message: string } | null }>, message: RegExp) => assert.match((await promise).error?.message ?? 'no error', message);

  await t.test('visitors get 8 pieces, no sizes, no orders', async () => {
    assert.equal((await visitor.from('products').select('id')).data!.length, 8);
    assert.equal((await visitor.from('products').select('id').eq('slug', 'deep-dye-tee')).data!.length, 0);
    for (const table of ['variants', 'orders', 'order_items', 'addresses']) await says(visitor.from(table).select('*'), /permission denied/);
    await says(order([{ variant_id: hoodie!.id, quantity: 1 }], address, visitor), /permission denied/);
  });

  await t.test('members see everything but change nothing', async () => {
    assert.equal((await a.client.from('products').select('id')).data!.length, 16);
    assert.equal((await a.client.from('products').update({ price: 1 }).neq('price', 0).select()).data!.length, 0);
    assert.equal((await a.client.from('variants').update({ stock: 999 }).neq('stock', 999).select()).data!.length, 0);
    assert.equal((await a.client.from('settings').update({ whatsapp: '10000000000' }).eq('id', true).select()).data!.length, 0);
    await says(a.client.from('products').insert({ slug: 'x', name: 'x', type: 'Shirts', colour: 'x', price: 1 }), /row-level security/);
    await says(a.client.from('orders').insert({}), /permission denied/);
    await says(a.client.rpc('join_allowed', { p_ip_hash: 'x' }), /permission denied/);
    await says(a.client.storage.from('products').upload('x.jpg', new Blob(['x'], { type: 'image/jpeg' }), { contentType: 'image/jpeg' }), /row-level security/);
  });

  await t.test('orders are priced here and stay private', async () => {
    const { data: number, error } = await order([{ variant_id: hoodie!.id, quantity: 2, unit_price: 1 }]);
    assert.equal(error, null);
    const { data: mine } = await a.client.from('orders').select('*, order_items(*)').eq('number', number).single();
    assert.deepEqual([mine.subtotal, mine.delivery_fee, mine.total, mine.status], [32000, 6000, 38000, 'new']);
    assert.equal((await b.client.from('orders').select('id')).data!.length, 0);
    assert.equal((await b.client.from('order_items').select('id')).data!.length, 0);
    assert.equal((await b.client.from('addresses').select('id')).data!.length, 0);
    assert.equal((await a.client.from('addresses').select('id')).data!.length, 1);
    await says(a.client.rpc('set_order_status', { p_number: number, p_status: 'paid' }), /NOT_ALLOWED/);
    await says(a.client.from('orders').update({ total: 1 }).eq('number', number), /permission denied/);
    await says(b.client.from('addresses').insert({ ...address, phone: '08031234567', user_id: a.id }), /row-level security/);
  });

  await t.test('customers cancel their own order, only before payment', async () => {
    const item = { variant_id: hoodie!.id, quantity: 1 };
    const [{ data: first }, { data: second }] = [await order([item]), await order([item])];
    const cancel = (who: typeof a.client, number: string) => who.rpc('cancel_my_order', { p_number: number });
    const see = async (number: string) => (await a.client.from('orders').select('status, cancelled_at, cancelled_by_customer').eq('number', number).single()).data!;
    await says(cancel(visitor, first), /permission denied/);
    await says(cancel(b.client, first), /NOT_FOUND/);
    assert.equal((await see(first)).status, 'new');
    assert.equal((await cancel(a.client, first)).error, null);
    const done = await see(first);
    assert.deepEqual([done.status, done.cancelled_by_customer, Boolean(done.cancelled_at)], ['cancelled', true, true]);
    await says(cancel(a.client, first), /BAD_STEP/);
    for (const status of ['paid', 'sent', 'delivered']) {
      assert.equal((await admin.from('orders').update({ status }).eq('number', second)).error, null);
      await says(cancel(a.client, second), /BAD_STEP/);
    }
    const { data: after } = await a.client.from('variants').select('stock').eq('id', hoodie!.id).single();
    assert.equal(after!.stock, hoodie!.stock);
  });

  await t.test('bad orders are refused', async () => {
    const item = { variant_id: hoodie!.id, quantity: 1 };
    await says(order([]), /EMPTY_BAG/);
    await says(order(null), /EMPTY_BAG/);
    await says(order([{ ...item, quantity: -5 }]), /BAD_QUANTITY/);
    await says(order([{ ...item, quantity: 6 }, { ...item, quantity: 6 }]), /BAD_QUANTITY/);
    await says(order([{ ...item, quantity: 10 }]), /OUT_OF_STOCK/);
    await says(order([{ variant_id: crypto.randomUUID(), quantity: 1 }]), /OUT_OF_STOCK/);
    await says(order([item], { ...address, state: 'Atlantis' }), /NO_DELIVERY/);
    await says(order([item], { ...address, phone: '12' }), /BAD_ADDRESS/);
    await says(order([item], {}), /BAD_ADDRESS/);
  });

  await t.test('Navon answers members only, 20 questions a day', async () => {
    await says(visitor.rpc('ask_navon'), /permission denied/);
    const answers = (await Promise.all(Array.from({ length: 22 }, () => b.client.rpc('ask_navon')))).map((r) => r.data);
    assert.deepEqual([answers.filter((x) => x === 'OK').length, answers.filter((x) => x === 'MINE').length], [20, 2]);
    assert.equal((await a.client.rpc('ask_navon')).data, 'OK');
  });

  await t.test('nobody becomes the owner without a code', async () => {
    assert.equal((await a.client.rpc('claim_owner', { p_code: 'guess' })).data, false);
    assert.equal((await a.client.rpc('is_owner')).data, false);
  });
});
