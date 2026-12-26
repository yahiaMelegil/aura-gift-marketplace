/** The catalog the site is built with: shown until the API answers, and whenever it cannot. */
export type Bi = { ar: string; en: string }

export type Product = {
  /** The box's slug: the same in the API, the cart and the picture files. */
  id: string
  name: Bi
  description: Bi
  /** Shekels. */
  price: number
  /** The site's own picture, or '' for a box it has none for. */
  image: string
  /** Uploaded pictures (the first one); they win over the built-in ones. */
  photos?: { photo: string; compact: string; thumb: string }
  /** Occasion slugs. */
  occasions: string[]
  /** 1 to 3 on the home page. */
  featured: number | null
  available: boolean
  tag?: Bi
  brand?: Bi
}

const brand: Bi = { ar: 'أورا للهدايا', en: 'AURA Gifts' }

export type Occasion = { slug: string; name: Bi; showOnHome: boolean }

export const occasions: Occasion[] = [
  { slug: 'birthdays', name: { ar: 'عيد ميلاد', en: 'Birthdays' }, showOnHome: true },
  { slug: 'new-baby', name: { ar: 'مولود جديد', en: 'New baby' }, showOnHome: true },
  { slug: 'graduation', name: { ar: 'تخرج', en: 'Graduation' }, showOnHome: true },
  { slug: 'ramadan-eid', name: { ar: 'رمضان والعيد', en: 'Ramadan & Eid' }, showOnHome: true },
  { slug: 'thank-you', name: { ar: 'شكر', en: 'Thank you' }, showOnHome: true },
  {
    slug: 'rest-relaxation',
    name: { ar: 'راحة واسترخاء', en: 'Rest & relaxation' },
    showOnHome: false,
  },
  { slug: 'corporate', name: { ar: 'الشركات', en: 'Corporate' }, showOnHome: false },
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
    occasions: ['birthdays', 'graduation'],
    featured: 1,
    available: true,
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
    occasions: ['thank-you'],
    featured: 2,
    available: true,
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
    occasions: ['thank-you'],
    featured: 3,
    available: true,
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
    occasions: ['birthdays', 'graduation'],
    featured: null,
    available: true,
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
    occasions: ['rest-relaxation'],
    featured: null,
    available: true,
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
    occasions: ['corporate'],
    featured: null,
    available: true,
    tag: { ar: 'إصدار محدود', en: 'Limited edition' },
    brand,
  },
]
