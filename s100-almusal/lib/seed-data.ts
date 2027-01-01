import { Product, WishlistItem } from './types';

export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 'demo-1',
    name: 'Beef Tapsilog',
    description:
      'Sweet-garlicky marinated sirloin tapa, toasted garlic sinangag, crispy malasado egg & house papaya atchara.',
    description_tl:
      'Manamis-namis at mabawang na marinated sirloin tapa, sinangag, crispy malasado na itlog, at house papaya atchara.',
    price: 155,
    category: 'silog',
    emoji: '🥩',
    badge: 'Pinoy Classic',
    in_stock: true,
    is_coming_soon: false,
    sort_order: 10,
  },
  {
    id: 'demo-2',
    name: 'Vigan Longsilog',
    description:
      'Two garlicky skinless Ilocos-style longganisa, sinangag, sunny-side itlog & spiced sukang Iloko.',
    description_tl:
      'Dalawang mabawang na skinless Ilocos-style longganisa, sinangag, sunny-side na itlog, at spiced sukang Iloko.',
    price: 139,
    category: 'silog',
    emoji: '🍳',
    badge: 'Bestseller',
    in_stock: true,
    is_coming_soon: false,
    sort_order: 20,
  },
  {
    id: 'demo-3',
    name: 'Crispy Boneless Bangsilog',
    description:
      'Golden Dagupan-style marinated bangus belly, sinangag, fried egg & salted egg-kamatis ensalada.',
    description_tl:
      'Malutong na Dagupan-style marinated bangus belly, sinangag, pritong itlog, at ensaladang itlog na pula at kamatis.',
    price: 165,
    category: 'silog',
    emoji: '🐟',
    badge: 'Paborito',
    in_stock: true,
    is_coming_soon: false,
    sort_order: 30,
  },
  {
    id: 'demo-4',
    name: 'Pampanga Pork Tocilog',
    description:
      'Caramelized sweet-cured pork tocino with garlic fried rice, malasado egg & pickled papaya.',
    description_tl:
      'Caramelized na sweet-cured pork tocino na may sinangag, malasado na itlog, at atsara.',
    price: 135,
    category: 'silog',
    emoji: '🥓',
    badge: null,
    in_stock: true,
    is_coming_soon: false,
    sort_order: 40,
  },
  {
    id: 'demo-4b',
    name: 'Toasted Corned Beef Silog',
    description:
      'Crispy-edged shredded corned beef sautéed with red onions, sinangag & sunny-side egg.',
    description_tl:
      'Malutong at ginisang corned beef na may pulang sibuyas, sinangag, at sunny-side na itlog.',
    price: 139,
    category: 'silog',
    emoji: '🥘',
    badge: null,
    in_stock: true,
    is_coming_soon: false,
    sort_order: 50,
  },
  {
    id: 'demo-4c',
    name: 'Crispy Baconsilog',
    description:
      'Smoky honey-cured crispy pork bacon strips served with toasted garlic sinangag & sunny-side egg.',
    description_tl:
      'Malutong na smoky honey-cured bacon strips na may kasamang sinangag at sunny-side na itlog.',
    price: 145,
    category: 'silog',
    emoji: '🥓',
    badge: 'Bagong Luto',
    in_stock: true,
    is_coming_soon: false,
    sort_order: 55,
  },
  {
    id: 'demo-4d',
    name: 'Jumbo Hotsilog',
    description:
      'Two pan-seared juicy red jumbo hotdogs with toasted garlic sinangag, fried egg & banana ketchup on the side.',
    description_tl:
      'Dalawang juicy jumbo red hotdog na may sinangag, pritong itlog, at banana ketchup sa tabi.',
    price: 115,
    category: 'silog',
    emoji: '🌭',
    badge: 'Sulit',
    in_stock: true,
    is_coming_soon: false,
    sort_order: 58,
  },
  {
    id: 'demo-8',
    name: 'Kapeng Barako (Mainit or Iced 16oz)',
    description:
      'Bold Batangas Liberica coffee brewed strong and lightly sweetened with muscovado sugar.',
    description_tl:
      'Matapang na Batangas Liberica coffee na bahagyang pinatamis ng muscovado sugar (mainit o iced).',
    price: 85,
    category: 'inumin',
    emoji: '☕',
    badge: 'Matapang!',
    in_stock: true,
    is_coming_soon: false,
    sort_order: 110,
  },
  {
    id: 'demo-9',
    name: 'Taho sa Umaga Cup (16oz)',
    description:
      'Warm silken soy pudding layered with dark caramelized arnibal syrup and chewy sago pearls.',
    description_tl:
      'Mainit at malambot na taho na may arnibal at makunat na sago.',
    price: 55,
    category: 'inumin',
    emoji: '🥤',
    badge: 'Until 10 AM',
    in_stock: true,
    is_coming_soon: false,
    sort_order: 130,
  },
  {
    id: 'demo-10',
    name: 'Lucky Me! Pancit Canton (Chilimansi 2-Pack)',
    description:
      'Pantry staple twin-pack for merienda or midnight condo cravings.',
    description_tl:
      'Paboritong twin-pack pancit canton para sa meryenda o midnight craving sa condo.',
    price: 34,
    category: 'sari_sari',
    subcategory: 'noodles',
    emoji: '🍜',
    badge: 'Tindahan Soon',
    in_stock: true,
    is_coming_soon: true,
    sort_order: 200,
  },
  {
    id: 'demo-11',
    name: 'Itlog na Pula & Fresh Eggs (Half-Dozen)',
    description:
      '4 fresh white eggs + 2 salted red eggs delivered unbroken straight to your unit door.',
    description_tl:
      '4 sariwang puting itlog + 2 itlog na pula, ligtas na ihahatid hanggang pinto ng unit.',
    price: 78,
    category: 'sari_sari',
    subcategory: 'pantry',
    emoji: '🥚',
    badge: 'Tindahan Soon',
    in_stock: true,
    is_coming_soon: true,
    sort_order: 210,
  },
  {
    id: 'demo-12',
    name: '5L Distilled Tubig Jug',
    description:
      'Sealed 5-liter drinking water bottle — no heavy carrying from the ground floor.',
    description_tl:
      'Selyadong 5-liter drinking water — hindi na kailangang magbuhat mula ground floor.',
    price: 85,
    category: 'sari_sari',
    subcategory: 'pantry',
    emoji: '💧',
    badge: 'Tindahan Soon',
    in_stock: true,
    is_coming_soon: true,
    sort_order: 220,
  },
];

export const FALLBACK_WISHLIST: WishlistItem[] = [
  {
    id: 'w-1',
    item_name: '1.5L Malamig na Coke / Coke Zero & Royal',
    requested_by_tower: 'Tower 2',
    votes: 16,
  },
  {
    id: 'w-2',
    item_name: 'Purefoods Tender Juicy Hotdog (500g pack)',
    requested_by_tower: 'Tower 1',
    votes: 13,
  },
  {
    id: 'w-3',
    item_name: 'Silver Swan Toyo, Datu Puti Suka & Mantika pouches',
    requested_by_tower: 'Tower 3',
    votes: 10,
  },
];
