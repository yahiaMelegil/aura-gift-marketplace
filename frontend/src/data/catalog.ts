/** Mock catalog from the design reference, until the backend serves it. Amounts are ILS. */
export type Bi = { ar: string; en: string }

export type Category = 'celebration' | 'thanks' | 'wellness' | 'corporate'

export const categories: { id: Category; label: Bi }[] = [
  { id: 'celebration', label: { ar: 'احتفال', en: 'Celebration' } },
  { id: 'thanks', label: { ar: 'شكر وامتنان', en: 'Thanks & appreciation' } },
  { id: 'wellness', label: { ar: 'راحة واسترخاء', en: 'Rest & relaxation' } },
  { id: 'corporate', label: { ar: 'الشركات', en: 'Corporate' } },
]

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
  { name: { ar: 'عيد ميلاد', en: 'Birthdays' }, image: '/images/occasions/box-pearl-600.webp' },
  { name: { ar: 'مولود جديد', en: 'New baby' }, image: '/images/occasions/box-silk-600.webp' },
  { name: { ar: 'تخرج', en: 'Graduation' }, image: '/images/occasions/box-coffee-600.webp' },
  {
    name: { ar: 'رمضان والعيد', en: 'Ramadan & Eid' },
    image: '/images/occasions/box-oud-600.webp',
  },
  { name: { ar: 'شكر', en: 'Thank you' }, image: '/images/occasions/atelier-600.webp' },
]

export const products: Product[] = [
  {
    id: 'oud-evening',
    name: { ar: 'مساء العود', en: 'Oud Evening' },
    description: {
      ar: 'تمور محشوة، عطر عود وشمعة عنبر.',
      en: 'Stuffed dates, oud fragrance and an amber candle.',
    },
    price: 485,
    image: '/images/box-oud.jpg',
    category: 'celebration',
    tag: { ar: 'الأكثر طلبًا', en: 'Bestseller' },
    brand,
  },
  {
    id: 'silk-and-cacao',
    name: { ar: 'حرير وكاكاو', en: 'Silk & Cacao' },
    description: {
      ar: 'شوكولاتة يدوية ووشاح حريري.',
      en: 'Handmade chocolates and a silk scarf.',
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
      ar: 'كوب خزفي وبن مختص وملعقة نحاسية.',
      en: 'Ceramic mug, specialty coffee and a copper spoon.',
    },
    price: 265,
    image: '/images/box-coffee.jpg',
    category: 'thanks',
    tag: { ar: 'جديد', en: 'New' },
    brand,
  },
  {
    id: 'pearl-letter',
    name: { ar: 'رسالة لؤلؤ', en: 'Pearl Letter' },
    description: {
      ar: 'ورد أبيض وسوار لؤلؤ وبطاقة.',
      en: 'White roses, a pearl bracelet and a card.',
    },
    price: 890,
    image: '/images/box-pearl.jpg',
    category: 'celebration',
    brand,
  },
  {
    id: 'quiet-hours',
    name: { ar: 'ساعات هادئة', en: 'Quiet Hours' },
    description: {
      ar: 'شمعة وأملاح استحمام وشاي أعشاب.',
      en: 'Candle, bath salts and herbal tea.',
    },
    price: 340,
    image: '/images/hero.jpg',
    category: 'wellness',
    brand,
  },
  {
    id: 'the-atelier',
    name: { ar: 'صندوق المشغل', en: 'Atelier Box' },
    description: {
      ar: 'تشكيلة موسمية يختارها فريق أورا.',
      en: 'A seasonal selection curated by Aura.',
    },
    price: 545,
    image: '/images/atelier.jpg',
    category: 'corporate',
    tag: { ar: 'إصدار محدود', en: 'Limited edition' },
    brand,
  },
]
