/** Mock catalog from the design reference, until the backend serves it. Amounts are ILS. */
export type Bi = { ar: string; en: string }

export type Category = 'celebration' | 'thanks' | 'wellness' | 'corporate'

export type Product = {
  id: string
  name: Bi
  description: Bi
  price: number
  image: string
  category: Category
  tag?: Bi
  brand: Bi
}

const brand: Bi = { ar: 'أورا للهدايا', en: 'AURA Gifts' }

/** `count` is only set once it comes from real data; the UI hides it otherwise. */
export type Occasion = { name: Bi; count?: number; image: string }

export const occasions: Occasion[] = [
  { name: { ar: 'عيد ميلاد', en: 'Birthdays' }, image: '/images/box-pearl.jpg' },
  { name: { ar: 'مولود جديد', en: 'New baby' }, image: '/images/box-silk.jpg' },
  { name: { ar: 'تخرج', en: 'Graduation' }, image: '/images/box-coffee.jpg' },
  { name: { ar: 'رمضان والعيد', en: 'Ramadan & Eid' }, image: '/images/box-oud.jpg' },
  { name: { ar: 'شكر', en: 'Thank you' }, image: '/images/atelier.jpg' },
]

export const products: Product[] = [
  {
    id: 'oud-evening',
    name: { ar: 'مساء العود', en: 'Oud Evening' },
    description: {
      ar: 'تمور محشوة، عطر عود صغير، شمعة بالعنبر.',
      en: 'Stuffed dates, a petite oud parfum, an amber candle.',
    },
    price: 485,
    image: '/images/box-oud.jpg',
    category: 'celebration',
    tag: { ar: 'الأكثر طلبًا', en: 'Most gifted' },
    brand,
  },
  {
    id: 'silk-and-cacao',
    name: { ar: 'حرير وكاكاو', en: 'Silk & Cacao' },
    description: {
      ar: 'شوكولاتة يدوية ووشاح حريري مطوي بعناية.',
      en: 'Hand-made chocolates and a folded silk scarf.',
    },
    price: 620,
    image: '/images/box-silk.jpg',
    category: 'thanks',
    brand,
  },
  {
    id: 'morning-ritual',
    name: { ar: 'طقس الصباح', en: 'Morning Ritual' },
    description: {
      ar: 'كوب خزفي، بن مختص، وملعقة نحاسية.',
      en: 'Ceramic cup, specialty beans, a brass spoon.',
    },
    price: 265,
    image: '/images/box-coffee.jpg',
    category: 'corporate',
    tag: { ar: 'جديد', en: 'New' },
    brand,
  },
  {
    id: 'pearl-letter',
    name: { ar: 'رسالة لؤلؤ', en: 'Pearl Letter' },
    description: {
      ar: 'ورد أبيض، سوار لؤلؤ، وبطاقة بخط اليد.',
      en: 'White roses, a pearl bracelet, a handwritten card.',
    },
    price: 890,
    image: '/images/box-pearl.jpg',
    category: 'celebration',
    brand,
  },
]
