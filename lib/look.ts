import type { Product } from './types.ts';

/** Cut-out photos have no background. The owner area names them this way when they're uploaded. */
export const isCutout = (src: string | undefined) => /-cutout\.(webp|png)$/.test(src ?? '');

const GROUNDS = {
  marigold: { ground: '#ffb320', ink: '#0c0c0e' },
  pepper: { ground: '#ff5f3a', ink: '#0c0c0e' },
  pink: { ground: '#ff9ec4', ink: '#0c0c0e' },
  neem: { ground: '#35c278', ink: '#0c0c0e' },
  sky: { ground: '#8fd0ff', ink: '#0c0c0e' },
  dye: { ground: '#2b35d8', ink: '#ffffff' },
};

function hsl(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, light = (max + min) / 2;
  const hue = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: hue * 60, vivid: d, light };
}

export const lightness = (hex: string) => hsl(hex).light;

/** Each piece gets a block of colour that its own colour stands out against. */
export function groundFor({ colour_hex, position }: Pick<Product, 'colour_hex' | 'position'>) {
  const { hue, vivid, light } = hsl(colour_hex);
  const fits: Array<keyof typeof GROUNDS> =
    light > 0.72 ? ['dye', 'pepper']
    : vivid < 0.08 ? (light < 0.45 ? ['pepper', 'neem', 'sky'] : ['dye', 'marigold'])
    : hue >= 180 && hue < 290 ? ['pink', 'marigold']
    : hue >= 55 && hue < 180 ? ['marigold', 'pink']
    : ['sky', 'dye'];
  return GROUNDS[fits[Math.abs(Math.round(position / 10)) % fits.length]];
}

export const groundStyle = (p: Pick<Product, 'colour_hex' | 'position'>) => {
  const { ground, ink } = groundFor(p);
  return { '--ground': ground, '--on-ground': ink } as React.CSSProperties;
};

export const isBottom = (type: Product['type']) => type === 'Trousers' || type === 'Shorts';
export const isTop = (type: Product['type']) => !isBottom(type) && type !== 'Accessories';
