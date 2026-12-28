export const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`;

const zone = 'Africa/Lagos';

export function kanoDate(value: string | Date) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: zone, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
}

export function kanoTime(value: string | Date) {
  return new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true })
    .format(new Date(value))
    .replace(/\s/g, ' ')
    .toLowerCase();
}

export const kanoStamp = (value: string | Date) => `${kanoDate(value)}, ${kanoTime(value)}`;

/** Where to go after sign-in. Only paths on this site are accepted. */
export function safeNext(value: unknown, fallback = '/collection') {
  if (typeof value !== 'string' || !/^\/(?![/\\])/.test(value) || /[\\\u0000-\u001f]/.test(value)) return fallback;
  return value;
}

/** A Nigerian number typed as 0803… or +234803… in the form wa.me needs. */
export function waPhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? `234${digits.slice(1)}` : digits;
}
