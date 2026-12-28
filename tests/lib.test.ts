import test from 'node:test';
import assert from 'node:assert/strict';
import { naira, safeNext, waPhone, kanoStamp } from '../lib/format.ts';
import { skyAt, kanoSentence } from '../lib/sky.ts';
import { orderMessage, waLink } from '../lib/whatsapp.ts';
import { groundFor, isCutout } from '../lib/look.ts';
import type { Order } from '../lib/types.ts';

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
