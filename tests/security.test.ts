// Plays the attacker against a local Supabase: another member, a copied sign-in,
// a past member, and an owner without the two-step code. Run like store.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = 'http://127.0.0.1:54321';
const key = process.env.SUPABASE_ANON_KEY ?? 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const address = { full_name: 'Test Buyer', phone: '0803 123 4567', state: 'Lagos', city: 'Yaba', street: '1 Test Road' };

/** Runs SQL as the database owner. Only ever reaches the database on this computer. */
const sql = (query: string) => execFileSync('docker', ['exec', 'supabase_db_mite-originals', 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qtAc', query], { encoding: 'utf8' }).trim();

/** The six digits an authenticator app would show. */
function code(secret: string, at = Date.now()) {
  const bits = [...secret].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(Math.floor(at / 30000)));
  const mac = createHmac('sha1', bytes).update(count).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1e6).padStart(6, '0');
}

test('attacks', { skip: !service && 'needs a local Supabase' }, async (t) => {
  const admin = createClient(url, service!, options);
  const visitor = createClient(url, key, options);
  const signIn = async (email: string, password: string) => {
    const client = createClient(url, key, options);
    assert.equal((await client.auth.signInWithPassword({ email, password })).error, null);
    return client;
  };
  const member = async (name: string) => {
    const email = `${name}-${crypto.randomUUID()}@example.com`, password = crypto.randomUUID();
    const made = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    const id = made.data.user!.id;
    t.after(() => admin.auth.admin.deleteUser(id));
    return { client: await signIn(email, password), id, email, password };
  };
  /** The same access token on another machine, as if a cookie had been copied. */
  const copy = async (who: SupabaseClient) =>
    createClient(url, key, { ...options, global: { headers: { Authorization: `Bearer ${(await who.auth.getSession()).data.session!.access_token}` } } });
  const says = async (promise: PromiseLike<{ error: { message: string } | null }>, message: RegExp) => assert.match((await promise).error?.message ?? 'no error', message);
  const size = sql(`select v.id from public.variants v join public.products p on p.id = v.product_id where p.slug = 'own-pace-tee' and v.size = 'M'`);
  const stock = () => Number(sql(`select stock from public.variants where id = '${size}'`));
  const order = (who: SupabaseClient, request?: string) => who.rpc('place_order', {
    p_items: [{ variant_id: size, quantity: 1 }], p_address: address, p_note: 'ring the bell', p_save: true, ...(request && { p_request: request }),
  });
  const ownerOf = (id: string) => sql(`insert into private.owners (user_id) values ('${id}')`);

  await t.test('every table has row security on', () => {
    assert.equal(sql(`select string_agg(n.nspname || '.' || c.relname, ', ') from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind in ('r','p') and not c.relrowsecurity and (n.nspname in ('public','private') or c.oid = 'supabase_migrations.schema_migrations'::regclass)`), '');
  });

  await t.test('visitors and members can run only the functions meant for them', () => {
    const may = (role: string) => sql(`select string_agg(p.proname, ' ' order by p.proname) from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('${role}', p.oid, 'execute')`);
    assert.equal(may('anon'), 'is_owner members_only_count');
    assert.equal(may('authenticated'), 'ask_navon cancel_my_order claim_owner delete_my_account is_owner members_only_count owner_door place_order set_order_status signed_in');
  });

  await t.test('an owner’s password alone opens nothing', async () => {
    const o = await member('owner'), buyer = await member('buyer');
    const { data: number } = await order(buyer.client);
    assert.equal((await o.client.rpc('owner_door')).data, null);
    ownerOf(o.id);
    assert.equal((await o.client.rpc('is_owner')).data, false);
    assert.equal((await o.client.rpc('owner_door')).data, 'SETUP');
    assert.equal((await o.client.from('orders').select('id')).data!.length, 0);
    assert.equal((await o.client.from('products').update({ price: 1 }).eq('slug', 'own-pace-tee').select()).data!.length, 0);
    await says(o.client.rpc('set_order_status', { p_number: number, p_status: 'paid' }), /NOT_ALLOWED/);

    const { data: factor } = await o.client.auth.mfa.enroll({ factorType: 'totp' });
    await says(o.client.auth.mfa.challengeAndVerify({ factorId: factor!.id, code: '000000' }), /Invalid/i);
    assert.equal((await o.client.auth.mfa.challengeAndVerify({ factorId: factor!.id, code: code(factor!.totp.secret) })).error, null);
    assert.equal((await o.client.rpc('owner_door')).data, 'OPEN');
    assert.equal((await o.client.from('orders').select('id').eq('number', number)).data!.length, 1);

    // A thief with the password still can't get in, take the code away, add their own, or change the password.
    const thief = await signIn(o.email, o.password);
    assert.equal((await thief.rpc('owner_door')).data, 'CODE');
    assert.equal((await thief.from('orders').select('id')).data!.length, 0);
    assert.notEqual((await thief.auth.mfa.unenroll({ factorId: factor!.id })).error, null);
    const second = await thief.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'thief' });
    assert.notEqual(second.error, null);
    assert.notEqual((await thief.auth.updateUser({ password: crypto.randomUUID() })).error, null);

    // Two people press "paid" at once: stock goes down once.
    const before = stock();
    const both = await Promise.all([1, 2].map(() => o.client.rpc('set_order_status', { p_number: number, p_status: 'paid' })));
    assert.deepEqual(both.map((r) => r.error?.message ?? 'ok').sort(), ['BAD_STEP', 'ok']);
    assert.equal(stock(), before - 1);
    assert.equal((await o.client.rpc('set_order_status', { p_number: number, p_status: 'cancelled' })).error, null);
    assert.equal(stock(), before);
    await says(o.client.rpc('delete_my_account'), /OWNER/);
  });

  await t.test('a copied sign-in dies when its owner signs out or changes the password', async () => {
    const a = await member('a');
    await order(a.client);
    const stolen = await copy(a.client), phone = await signIn(a.email, a.password), stolenPhone = await copy(phone);
    assert.equal((await stolen.from('orders').select('id')).data!.length, 1);
    await a.client.auth.signOut({ scope: 'local' });
    assert.equal((await stolen.from('orders').select('id')).data!.length, 0);
    assert.equal((await stolen.from('order_items').select('id')).data!.length, 0);
    assert.equal((await stolen.from('addresses').select('id')).data!.length, 0);
    assert.equal((await stolen.rpc('signed_in')).data, false);
    await says(order(stolen), /SIGN_IN/);
    await says(stolen.rpc('ask_navon'), /SIGN_IN/);
    await says(stolen.rpc('cancel_my_order', { p_number: 'x' }), /SIGN_IN/);
    await says(stolen.from('addresses').insert({ ...address, phone: '08031234567' }), /row-level security/);
    // The other device carries on, until the password changes somewhere else.
    assert.equal((await stolenPhone.rpc('signed_in')).data, true);
    const laptop = await signIn(a.email, a.password);
    assert.equal((await laptop.auth.updateUser({ password: crypto.randomUUID() })).error, null);
    await laptop.auth.signOut({ scope: 'others' });
    assert.equal((await stolenPhone.rpc('signed_in')).data, false);
    assert.equal((await laptop.rpc('signed_in')).data, true);
  });

  await t.test('the same order sent twice counts once', async () => {
    const a = await member('twice'), b = await member('other');
    const request = crypto.randomUUID();
    const sent = await Promise.all([order(a.client, request), order(a.client, request)]);
    assert.deepEqual(sent.map((r) => r.error), [null, null]);
    assert.equal(sent[0].data, sent[1].data);
    assert.equal((await a.client.from('orders').select('id')).data!.length, 1);
    assert.notEqual((await order(a.client, crypto.randomUUID())).data, sent[0].data);
    // Someone else's request number doesn't show them that order.
    assert.notEqual((await order(b.client, request)).data, sent[0].data);
  });

  await t.test('one inbox opens one account', async () => {
    const tail = Date.now(), made: string[] = [];
    t.after(() => Promise.all(made.map((id) => admin.auth.admin.deleteUser(id))));
    const join = async (email: string) => {
      const { data, error } = await admin.auth.admin.createUser({ email, password: crypto.randomUUID(), email_confirm: true });
      if (data.user) made.push(data.user.id);
      return !error;
    };
    assert.equal(await join(`mite.test${tail}@gmail.com`), true);
    assert.equal(await join(`MiteTest${tail}+2@gmail.com`), false);
    assert.equal(await join(`m.i.t.e.test${tail}@googlemail.com`), false);
    assert.equal((await admin.rpc('email_taken', { p_email: `mitetest${tail}+x@gmail.com` })).data, true);
    assert.equal((await admin.rpc('email_taken', { p_email: `free${tail}@gmail.com` })).data, false);
    // Dots matter elsewhere.
    assert.equal(await join(`a.b${tail}@example.com`), true);
    assert.equal(await join(`ab${tail}@example.com`), true);
    await says(visitor.rpc('email_taken', { p_email: 'x@example.com' }), /permission denied/);
  });

  await t.test('deleting an account really deletes', async () => {
    const a = await member('leaver');
    const [{ data: open }, { data: done }] = [await order(a.client), await order(a.client)];
    sql(`update public.orders set status = 'paid' where number = '${done}'`);
    await says(a.client.rpc('delete_my_account'), /OPEN_ORDER/);
    sql(`update public.orders set status = 'delivered' where number = '${done}'`);
    sql(`update auth.sessions set created_at = now() - interval '1 hour' where user_id = '${a.id}'`);
    await says(a.client.rpc('delete_my_account'), /SIGN_IN_AGAIN/);
    const fresh = await signIn(a.email, a.password), stolen = await copy(fresh);
    assert.equal((await fresh.rpc('delete_my_account')).error, null);
    assert.equal(sql(`select count(*) from auth.users where id = '${a.id}'`), '0');
    assert.equal(sql(`select count(*) from public.addresses where user_id = '${a.id}'`), '0');
    // The sale stays in the books with nothing that says who bought it.
    assert.equal(sql(`select string_agg(status || ':' || total, ' ' order by status) from public.orders where number in ('${open}','${done}')`), 'cancelled:22000 delivered:22000');
    const left = sql(`select json_agg(o) from public.orders o where number in ('${open}','${done}')`);
    for (const trace of [a.id, a.email, 'Test Buyer', '08031234567', 'Test Road', 'Yaba', 'ring the bell']) assert.ok(!left.includes(trace), trace);
    assert.equal((await stolen.rpc('signed_in')).data, false);
    await says(order(stolen), /SIGN_IN/);
    assert.notEqual((await visitor.auth.signInWithPassword({ email: a.email, password: a.password })).error, null);
  });

  await t.test('joining needs a sound password and an adult', async () => {
    const made: string[] = [];
    const join = async (body: object) => {
      const res = await fetch(`${url}/functions/v1/join`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key }, body: JSON.stringify(body) });
      const said = await res.json();
      return said.error ?? 'ok';
    };
    const email = `join-${crypto.randomUUID()}@example.com`, password = crypto.randomUUID();
    made.push(email);
    t.after(() => sql(`delete from auth.users where email = '${email}'`));
    assert.equal(await join({ email, password }), 'AGE');
    assert.equal(await join({ email, password: 'short', adult: true }), 'PASSWORD');
    assert.equal(await join({ email, password: 'Password123', adult: true }), 'LEAKED');
    assert.equal(await join({ email, password: email, adult: true }), 'LEAKED');
    assert.equal(sql(`select count(*) from auth.users where email = '${email}'`), '0');
    assert.equal(await join({ email, password, adult: true }), 'ok');
    assert.equal(await join({ email: email.toUpperCase(), password, adult: true }), 'EXISTS');
  });
});
