import { EggChoice, ExtraEggChoice, OrderItemOptions, RiceChoice } from './types';
import type { Language } from './i18n';

export interface OptionChoice<T extends string> {
  id: T;
  extraPrice: number;
  label: Record<Language, string>;
}

export const EGG_OPTIONS: OptionChoice<EggChoice>[] = [
  {
    id: 'sunny_side_up',
    extraPrice: 0,
    label: { en: 'Sunny-Side Up', tl: 'Sunny-Side Up' },
  },
  {
    id: 'scrambled',
    extraPrice: 0,
    label: { en: 'Scrambled', tl: 'Scrambled' },
  },
  {
    id: 'soft_boiled',
    extraPrice: 0,
    label: { en: 'Soft Boiled', tl: 'Soft Boiled (Malasado)' },
  },
  {
    id: 'hard_boiled',
    extraPrice: 0,
    label: { en: 'Hard Boiled', tl: 'Hard Boiled (Nilaga)' },
  },
  {
    id: 'tamagoyaki',
    extraPrice: 50,
    label: { en: 'Tamagoyaki', tl: 'Tamagoyaki' },
  },
];

export const EXTRA_EGG_OPTIONS: OptionChoice<ExtraEggChoice>[] = [
  {
    id: 'sunny_side_up',
    extraPrice: 25,
    label: { en: 'Sunny-Side Up', tl: 'Sunny-Side Up' },
  },
  {
    id: 'scrambled',
    extraPrice: 25,
    label: { en: 'Scrambled', tl: 'Scrambled' },
  },
  {
    id: 'soft_boiled',
    extraPrice: 25,
    label: { en: 'Soft Boiled', tl: 'Soft Boiled (Malasado)' },
  },
  {
    id: 'hard_boiled',
    extraPrice: 25,
    label: { en: 'Hard Boiled', tl: 'Hard Boiled (Nilaga)' },
  },
];

export const RICE_OPTIONS: OptionChoice<RiceChoice>[] = [
  {
    id: 'garlic',
    extraPrice: 0,
    label: { en: 'Garlic Rice', tl: 'Sinangag (Garlic)' },
  },
  {
    id: 'plain',
    extraPrice: 0,
    label: { en: 'Plain Rice', tl: 'Plain Rice (Kanin)' },
  },
];

export const EXTRA_RICE_OPTIONS: OptionChoice<RiceChoice>[] = [
  {
    id: 'plain',
    extraPrice: 35,
    label: { en: 'Extra Plain Rice', tl: 'Extra Plain Rice (Kanin)' },
  },
  {
    id: 'garlic',
    extraPrice: 45,
    label: { en: 'Extra Garlic Rice', tl: 'Extra Sinangag (Garlic)' },
  },
];

export const ATCHARA_EXTRA_PRICE = 25;

export function getEggExtraPrice(egg?: EggChoice): number {
  return EGG_OPTIONS.find((opt) => opt.id === egg)?.extraPrice ?? 0;
}

export function getExtraEggPrice(extraEgg?: ExtraEggChoice | null): number {
  if (!extraEgg) return 0;
  return EXTRA_EGG_OPTIONS.find((opt) => opt.id === extraEgg)?.extraPrice ?? 0;
}

export function getExtraRicePrice(extraRice?: RiceChoice | null): number {
  if (!extraRice) return 0;
  return EXTRA_RICE_OPTIONS.find((opt) => opt.id === extraRice)?.extraPrice ?? 0;
}

export function getSilogExtraPrice(options?: OrderItemOptions | null): number {
  if (!options) return 0;
  return (
    getEggExtraPrice(options.egg) +
    getExtraEggPrice(options.extraEgg) +
    getExtraRicePrice(options.extraRice) +
    (options.addAtchara ? ATCHARA_EXTRA_PRICE : 0)
  );
}

export function buildCartKey(productId: string, options?: OrderItemOptions): string {
  if (
    !options ||
    (!options.egg &&
      !options.rice &&
      !options.extraEgg &&
      !options.extraRice &&
      !options.addAtchara)
  ) {
    return productId;
  }
  return `${productId}::egg=${options.egg ?? ''}::rice=${options.rice ?? ''}::extraEgg=${options.extraEgg ?? ''}::extraRice=${options.extraRice ?? ''}::atchara=${options.addAtchara ? 1 : 0}`;
}

export function formatOrderItemOptions(
  options: OrderItemOptions | null | undefined,
  lang: Language = 'en'
): string {
  if (!options) return '';
  const parts: string[] = [];

  if (options.egg) {
    const eggOpt = EGG_OPTIONS.find((o) => o.id === options.egg);
    if (eggOpt) {
      parts.push(
        eggOpt.extraPrice > 0
          ? `${eggOpt.label[lang]} (+₱${eggOpt.extraPrice})`
          : eggOpt.label[lang]
      );
    }
  }

  if (options.rice) {
    const riceOpt = RICE_OPTIONS.find((o) => o.id === options.rice);
    if (riceOpt) {
      parts.push(riceOpt.label[lang]);
    }
  }

  if (options.extraEgg) {
    const extraEggOpt = EXTRA_EGG_OPTIONS.find((o) => o.id === options.extraEgg);
    if (extraEggOpt) {
      parts.push(
        `Extra ${extraEggOpt.label[lang]} (+₱${extraEggOpt.extraPrice})`
      );
    }
  }

  if (options.extraRice) {
    const extraRiceOpt = EXTRA_RICE_OPTIONS.find(
      (o) => o.id === options.extraRice
    );
    if (extraRiceOpt) {
      parts.push(`${extraRiceOpt.label[lang]} (+₱${extraRiceOpt.extraPrice})`);
    }
  }

  if (options.addAtchara) {
    parts.push(
      lang === 'tl'
        ? `Dagdag Atchara (+₱${ATCHARA_EXTRA_PRICE})`
        : `Add Atchara (+₱${ATCHARA_EXTRA_PRICE})`
    );
  }

  return parts.join(' • ');
}
