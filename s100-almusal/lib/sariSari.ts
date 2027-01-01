import { Product } from './types';

export type SariSariSubcategory =
  | 'all'
  | 'drinks'
  | 'noodles'
  | 'pantry'
  | 'personal_care'
  | 'laundry';

export const SARI_SARI_SUBCATEGORIES: {
  id: SariSariSubcategory;
  emoji: string;
}[] = [
  { id: 'all', emoji: '🏪' },
  { id: 'drinks', emoji: '☕' },
  { id: 'noodles', emoji: '🍜' },
  { id: 'pantry', emoji: '🍳' },
  { id: 'personal_care', emoji: '🧴' },
  { id: 'laundry', emoji: '🫧' },
];

export function getSariSariSubcategory(
  product: Pick<Product, 'name' | 'description'>
): Exclude<SariSariSubcategory, 'all'> {
  const text = `${product.name} ${product.description}`.toLowerCase();

  // Check laundry and personal care before pantry so "Olive Oil" in shampoo stays in personal care
  if (
    text.includes('surf') ||
    text.includes('downy') ||
    text.includes('detergent') ||
    text.includes('fabric') ||
    text.includes('laundry')
  ) {
    return 'laundry';
  }

  if (
    text.includes('cream silk') ||
    text.includes('palmolive') ||
    text.includes('shampoo') ||
    text.includes('conditioner') ||
    text.includes('safeguard') ||
    text.includes('soap') ||
    text.includes('colgate') ||
    text.includes('toothpaste') ||
    text.includes('tingi kit')
  ) {
    return 'personal_care';
  }

  if (
    text.includes('kopiko') ||
    text.includes('nescafe') ||
    text.includes('great taste') ||
    text.includes('milo') ||
    text.includes('energen') ||
    text.includes('nestea') ||
    text.includes('coffee') ||
    text.includes('iced tea') ||
    text.includes('cereal drink')
  ) {
    return 'drinks';
  }

  if (
    text.includes('lucky me') ||
    text.includes('pancit canton') ||
    text.includes('mami') ||
    text.includes('batchoy') ||
    text.includes('lomi') ||
    text.includes('noodle') ||
    text.includes('pasta') ||
    text.includes('mac & cheese') ||
    text.includes('baked mac')
  ) {
    return 'noodles';
  }

  return 'pantry';
}
