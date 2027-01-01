import { Product, SariSariSubcategoryValue } from './types';

export type SariSariSubcategory = 'all' | SariSariSubcategoryValue;

export const SARI_SARI_SUBCATEGORY_OPTIONS: {
  id: SariSariSubcategoryValue;
  emoji: string;
  label: string;
}[] = [
  { id: 'drinks', emoji: '☕', label: 'Drinks & Coffee' },
  { id: 'noodles', emoji: '🍜', label: 'Noodles & Pasta' },
  { id: 'pantry', emoji: '🍳', label: 'Pantry & Cooking' },
  { id: 'personal_care', emoji: '🧴', label: 'Personal Care' },
  { id: 'laundry', emoji: '🫧', label: 'Laundry Care' },
];

export const SARI_SARI_SUBCATEGORIES: {
  id: SariSariSubcategory;
  emoji: string;
}[] = [
  { id: 'all', emoji: '🏪' },
  ...SARI_SARI_SUBCATEGORY_OPTIONS.map(({ id, emoji }) => ({ id, emoji })),
];

const VALID_SUBCATEGORIES = new Set<string>(
  SARI_SARI_SUBCATEGORY_OPTIONS.map((opt) => opt.id)
);

export function isSariSariSubcategoryValue(
  value: unknown
): value is SariSariSubcategoryValue {
  return typeof value === 'string' && VALID_SUBCATEGORIES.has(value);
}

export function getSariSariSubcategory(
  product: Pick<Product, 'subcategory'>
): SariSariSubcategoryValue {
  if (isSariSariSubcategoryValue(product.subcategory)) {
    return product.subcategory;
  }
  return 'pantry';
}
