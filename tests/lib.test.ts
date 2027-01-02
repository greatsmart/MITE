import test from 'node:test';
import assert from 'node:assert/strict';
import { naira, safeNext, waPhone, kanoStamp } from '../lib/format.ts';
import { skyAt, kanoSentence } from '../lib/sky.ts';
import { orderMessage, waLink } from '../lib/whatsapp.ts';
import { groundFor, isCutout } from '../lib/look.ts';
import { readTurns, shopFacts } from '../lib/navon-prompt.ts';
import { saveExchange } from '../lib/navon-training.ts';
import { isLeaked } from '../supabase/functions/join/leaked.ts';
import type { Order, Product, Variant } from '../lib/types.ts';

test('sign-in only returns to pages on this site', () => {
  assert.equal(safeNext('/collection/own-pace-tee'), '/collection/own-pace-tee');
  for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '/a\\b', '/\t/evil.com', undefined, ['/a']])
    assert.equal(safeNext(bad), '/collection');
});

test('times are Kano times', () => {
  assert.equal(kanoStamp('2026-12-28T17:00:00Z'), '28 December 2026, 6:00 pm');
  assert.equal(kanoSentence(new Date('2026-12-28T17:53:00Z')), 'It’s 6:53 in the evening in Kano.');
  assert.equal(skyAt(new Date('2026-12-28T23:30:00Z')).name, 'night');
  assert.equal(skyAt(new Date('2026-12-28T11:30:00Z')).name, 'noon');
});

test('phone numbers become WhatsApp numbers', () => {
  assert.equal(waPhone('0803 123 4567'), '2348031234567');
  assert.equal(waPhone('+2348031234567'), '2348031234567');
});

test('the WhatsApp message carries the whole order', () => {
  const order = {
    number: 'MO-ACDEFG', full_name: 'Test & Buyer', phone: '08031234567', street: '1 Test Road', landmark: 'the park', city: 'Kano', state: 'Kano',
    note: 'Call first', delivery_fee: 2000, total: 78000,
    order_items: [{ product_name: 'Slow Hour hoodie', colour: 'Indigo', size: 'M', unit_price: 38000, quantity: 2 }],
  } as Order;
  const text = orderMessage(order);
  for (const part of ['MO-ACDEFG', '2 × Slow Hour hoodie, Indigo, size M: ₦76,000', `Total: ${naira(78000)}`, 'Test & Buyer', 'Near the park', 'Note: Call first'])
    assert.ok(text.includes(part), part);
  assert.equal(new URL(waLink('2349126900632', text)).searchParams.get('text'), text);
});

test('every piece stands out on its block of colour', () => {
  const lum = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const colour_hex of ['#2b3a67', '#e4e1d8', '#5c6340', '#3a3a3d', '#a8634a', '#c3aa82', '#cfc4ae', '#232325', '#ff0000', '#ffffff', '#000000', '#888888'])
    for (const position of [0, 10, 20, 30, 999]) {
      const { ground, ink } = groundFor({ colour_hex, position });
      assert.ok(contrast(ground, ink) >= 4.5, `${colour_hex} text`);
      assert.notEqual(ground, colour_hex);
    }
  assert.ok(isCutout('/samples/quiet-shirt-cutout.webp') && isCutout('https://x.co/a-cutout.png') && !isCutout('/a.jpg') && !isCutout(undefined));
});

test('Navon only accepts a sensible chat', () => {
  const you = (text: string) => ({ who: 'you', text }), navon = (text: string) => ({ who: 'navon', text });
  assert.deepEqual(readTurns([navon('Hi'), you(' Which size? ')]), [you('Which size?')]);
  assert.equal(readTurns(Array.from({ length: 40 }, (_, i) => (i % 2 ? navon('a') : you('q'))).concat(you('last')))!.length, 11);
  for (const bad of [null, 'hi', [], [navon('Hi')], [you('')], [you('x'.repeat(601))], [{ who: 'system', text: 'x' }], [{ who: 'you', text: 5 }], [null]])
    assert.equal(readTurns(bad), null);
});

test('Navon is told the shop’s own prices, sizes and stock', () => {
  const facts = shopFacts({
    products: [{ id: '1', slug: 'own-pace-tee', name: 'Own Pace tee', type: 'T-shirts', colour: 'Bone', price: 18000, description: 'Heavy cotton.', details: '', care: '' } as Product],
    variants: [['S', 0], ['M', 2], ['L', 9]].map(([size, stock], i) => ({ id: String(i), product_id: '1', size, stock, position: i }) as Variant),
    zones: [{ id: 'z', name: 'Kano', states: ['Kano'], fee: 1500, eta: '1 to 2 days', position: 0 }],
    settings: { whatsapp: '1', notice: '', payment_note: 'Bank transfer.', returns_note: '7 days.' },
  });
  for (const part of ['own-pace-tee | Own Pace tee', '₦18,000', 'in stock: M (2 left), L |', 'Kano (Kano): ₦1,500, 1 to 2 days', 'Bank transfer.', '7 days.'])
    assert.ok(facts.includes(part), part);
});

test('chats leave the site only when saving is on, without the account id', async (t) => {
  const sent: { url: string; body: string }[] = [];
  t.mock.method(globalThis, 'fetch', async (url: URL, init: RequestInit) => { sent.push({ url: String(url), body: String(init.body) }); return new Response(null, { status: 204 }); });
  const env = { NAVON_COLLECT_URL: 'https://store.example', NAVON_COLLECT_KEY: 'k'.repeat(40) };
  Object.assign(process.env, env);
  t.after(() => { for (const name of [...Object.keys(env), 'NAVON_LOG_TEXT']) delete process.env[name]; });
  await saveExchange('member-1', 'q', 'a', 'm');
  assert.equal(sent.length, 0);
  process.env.NAVON_LOG_TEXT = 'true';
  await saveExchange('member-1', 'q', 'a', 'm');
  assert.equal(sent[0].url, 'https://store.example/navon/training');
  assert.ok(!sent[0].body.includes('member-1'));
  assert.match(JSON.parse(sent[0].body).person, /^[a-f0-9]{32}$/);
});

test('passwords that thieves already try are refused', async (t) => {
  // The leaked list as the real service sends it: endings of scrambled passwords, with made-up padding at 0.
  let asked = '';
  const answer = t.mock.method(globalThis, 'fetch', async (to: string) => {
    asked = to;
    return new Response('0018A45C4D1DEF81644B54AB7F969B88D65:3\r\nC6008F9CAB4083784CBD1874F76618D2A97:0\r\n6CDEBDE28B9C4ECF4B2C4EE3F1E0E0F0F0F:1');
  });
  const { createHash } = await import('node:crypto');
  const mark = (p: string) => createHash('sha1').update(p).digest('hex').toUpperCase();
  for (const easy of ['Password123', '12345678', 'aaaaaaaa', 'MiteOriginals2027', 'Buyer@example.com']) assert.equal(await isLeaked(easy, 'buyer@example.com'), true, easy);
  assert.equal(asked, '', 'an easy password is never sent anywhere');
  assert.equal(await isLeaked('lantern goat harbour'), false);
  assert.equal(asked, `https://api.pwnedpasswords.com/range/${mark('lantern goat harbour').slice(0, 5)}`);
  answer.mock.mockImplementation(async () => new Response(`${mark('lantern goat harbour').slice(5)}:12\r\n`));
  assert.equal(await isLeaked('lantern goat harbour'), true);
  answer.mock.mockImplementation(async () => new Response(`${mark('lantern goat harbour').slice(5)}:0\r\n`));
  assert.equal(await isLeaked('lantern goat harbour'), false);
  answer.mock.mockImplementation(async () => { throw new Error('down'); });
  assert.equal(await isLeaked('lantern goat harbour'), false);
});
