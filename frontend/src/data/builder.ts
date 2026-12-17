/** Mock builder options from the design reference, until the backend serves them. Amounts are ILS. */
import type { Bi } from './catalog'

export type Packaging = {
  id: string
  name: Bi
  desc: Bi
  price: number
  swatch: string
  capacity: number
}
export const packagings: Packaging[] = [
  {
    id: 'burgundy-rigid',
    name: { ar: 'الصندوق العنابي', en: 'The Burgundy' },
    desc: {
      ar: 'صندوق صلب بغطاء مغناطيسي وشريطة شمبانيا.',
      en: 'Rigid box, magnetic lid, champagne ribbon.',
    },
    price: 75,
    swatch: '#710625',
    capacity: 8,
  },
  {
    id: 'cream-keepsake',
    name: { ar: 'صندوق الذكرى', en: 'The Keepsake' },
    desc: { ar: 'صندوق كريمي يُحتفظ به بعد الهدية.', en: 'A cream box made to be kept long after.' },
    price: 60,
    swatch: '#FBEBE4',
    capacity: 6,
  },
  {
    id: 'plum-petite',
    name: { ar: 'الصغير', en: 'The Petite' },
    desc: { ar: 'حجم صغير، حضور كبير.', en: 'Small in size, generous in presence.' },
    price: 40,
    swatch: '#34232A',
    capacity: 4,
  },
  {
    id: 'linen-pouch',
    name: { ar: 'حقيبة الكتان', en: 'Linen Pouch' },
    desc: { ar: 'كتان طبيعي برباط من الحرير.', en: 'Natural linen, tied with silk.' },
    price: 35,
    swatch: '#D2AC86',
    capacity: 5,
  },
]
export type BoxItem = { id: string; name: Bi; price: number; kind: Bi; hue: string }
export const boxItems: BoxItem[] = [
  {
    id: 'dates',
    name: { ar: 'تمور محشوة باللوز', en: 'Almond-stuffed dates' },
    price: 58,
    kind: { ar: 'حلويات', en: 'Sweets' },
    hue: '#8a5a3c',
  },
  {
    id: 'chocolate',
    name: { ar: 'شوكولاتة داكنة 70%', en: '70% dark chocolate' },
    price: 45,
    kind: { ar: 'حلويات', en: 'Sweets' },
    hue: '#4a2b22',
  },
  {
    id: 'oud',
    name: { ar: 'عطر عود 10 مل', en: 'Oud parfum 10ml' },
    price: 185,
    kind: { ar: 'عطور', en: 'Fragrance' },
    hue: '#710625',
  },
  {
    id: 'candle',
    name: { ar: 'شمعة العنبر', en: 'Amber candle' },
    price: 95,
    kind: { ar: 'منزل', en: 'Home' },
    hue: '#D2AC86',
  },
  {
    id: 'scarf',
    name: { ar: 'وشاح حريري', en: 'Silk scarf' },
    price: 220,
    kind: { ar: 'إكسسوار', en: 'Accessory' },
    hue: '#b98a8f',
  },
  {
    id: 'coffee',
    name: { ar: 'بن مختص', en: 'Specialty coffee' },
    price: 68,
    kind: { ar: 'مشروبات', en: 'Drinks' },
    hue: '#5b3a29',
  },
  {
    id: 'tea',
    name: { ar: 'شاي الورد', en: 'Rose tea' },
    price: 39,
    kind: { ar: 'مشروبات', en: 'Drinks' },
    hue: '#c98d93',
  },
  {
    id: 'notebook',
    name: { ar: 'دفتر جلدي', en: 'Leather notebook' },
    price: 110,
    kind: { ar: 'قرطاسية', en: 'Stationery' },
    hue: '#34232A',
  },
  {
    id: 'bracelet',
    name: { ar: 'سوار لؤلؤ', en: 'Pearl bracelet' },
    price: 340,
    kind: { ar: 'مجوهرات', en: 'Jewelry' },
    hue: '#e8dccb',
  },
  {
    id: 'salts',
    name: { ar: 'أملاح استحمام', en: 'Bath salts' },
    price: 52,
    kind: { ar: 'عناية', en: 'Care' },
    hue: '#d9c3b0',
  },
]
export type CardStyle = { id: string; name: Bi; price: number; bg: string; fg: string }
export const cardStyles: CardStyle[] = [
  {
    id: 'cream',
    name: { ar: 'كريمي كلاسيكي', en: 'Classic cream' },
    price: 0,
    bg: '#F6E9D8',
    fg: '#710D2B',
  },
  {
    id: 'burgundy',
    name: { ar: 'عنّابي بحروف ذهبية', en: 'Burgundy with gold lettering' },
    price: 15,
    bg: '#710625',
    fg: '#FFE0A8',
  },
  {
    id: 'plum',
    name: { ar: 'خوخي داكن', en: 'Deep peach' },
    price: 15,
    bg: '#E9B9A6',
    fg: '#561124',
  },
]
