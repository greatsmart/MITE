export type Design = {
  slug: string; name: string; fabric?: string; gsm?: number;
  heads: string[]; rows: string[][]; note: string;
};

/** Pieces in the works. Sizes are the first pattern, in centimetres, and can change after a sample is sewn. */
export const DESIGNS: Design[] = [
  {
    slug: 'the-moon-tee', name: 'The Moon Tee', fabric: 'Cotton', gsm: 200,
    heads: ['Size', 'Chest', 'Shoulder', 'Length', 'Sleeve'],
    rows: [['M', '60', '57', '70', '22'], ['L', '62', '59', '72', '23'], ['XL', '64', '61', '74', '24']],
    note: 'In centimetres. Chest is measured flat, seam to seam.',
  },
  {
    slug: 'baggy-joggers', name: 'Baggy joggers',
    heads: ['Size', 'Waist', 'Inseam', 'Length', 'Leg opening'],
    rows: [['M', '78–84', '75', '106', '27.5'], ['L', '84–90', '76', '108', '28.5'], ['XL', '90–96', '77', '110', '29.5']],
    note: 'In centimetres. Waist is around the body, relaxed to stretched. Leg opening is measured flat.',
  },
  {
    slug: 'wide-leg-trousers', name: 'Wide-leg trousers',
    heads: ['Size', 'Waist', 'Inseam', 'Length', 'Leg opening'],
    rows: [['M', '82', '75', '104', '29'], ['L', '86', '76', '106', '30'], ['XL', '90', '77', '108', '31']],
    note: 'In centimetres. Waist is around the body. Leg opening is measured flat.',
  },
];
