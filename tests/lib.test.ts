import test from 'node:test';
import assert from 'node:assert/strict';
import { naira, safeNext, waPhone, kanoStamp } from '../lib/format.ts';
import { skyAt, kanoSentence } from '../lib/sky.ts';
import { orderMessage, waLink } from '../lib/whatsapp.ts';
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
