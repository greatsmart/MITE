// The store keeps Kano time: the opening screen takes the colour of the sky there.
export interface Sky {
  name: 'night' | 'first-light' | 'morning' | 'noon' | 'late-afternoon' | 'dusk';
  tone: 'dark' | 'light';
  words: string;
}

const phases: Array<[from: number, sky: Sky]> = [
  [0, { name: 'night', tone: 'dark', words: 'at night' }],
  [5 * 60, { name: 'first-light', tone: 'dark', words: 'in the morning' }],
  [7 * 60, { name: 'morning', tone: 'light', words: 'in the morning' }],
  [12 * 60, { name: 'noon', tone: 'light', words: 'in the afternoon' }],
  [16 * 60, { name: 'late-afternoon', tone: 'light', words: 'in the afternoon' }],
  [18 * 60, { name: 'dusk', tone: 'dark', words: 'in the evening' }],
  [19 * 60 + 30, { name: 'night', tone: 'dark', words: 'in the evening' }],
  [21 * 60, { name: 'night', tone: 'dark', words: 'at night' }],
];

/** Kano is one hour ahead of UTC all year. */
export function skyAt(date: Date): Sky {
  const minutes = (date.getUTCHours() * 60 + date.getUTCMinutes() + 60) % 1440;
  return phases.findLast(([from]) => minutes >= from)![1];
}

export function kanoSentence(date: Date) {
  const minutes = (date.getUTCHours() * 60 + date.getUTCMinutes() + 60) % 1440;
  const hour = Math.floor(minutes / 60);
  return `It’s ${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${skyAt(date).words} in Kano.`;
}
