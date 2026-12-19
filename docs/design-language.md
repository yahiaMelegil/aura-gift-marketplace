# AURA design language

Taken from the redesigned pages (box builder, gift boxes, cart, hero). It is the reference for every new
section. Colours always come from the theme variables in `frontend/src/styles/theme.css`, never from a hex.

## Colour
| Role | Variable | Value |
| --- | --- | --- |
| Page | `--background` | `#FBEBE4` (pink ivory) |
| Card surface | `--card` | `#FCF3EC` |
| Border | `--border` | `#DCC5B8` (thin, warm) |
| Text | `--foreground` | `#351E28` (ink) |
| Headings, actions, active state | `--primary` | `#710625` (burgundy) |
| Accent line, ribbon, seal | `--secondary` | `#D2AC86` (champagne) |
| Dark panels (cart summary) | `--sidebar` | plum `#351E28`, text `--sidebar-foreground` |
| Total in dark panels | `--summary-highlight` | `#F0C796` |

Burgundy surfaces (marquee, footer) use `--primary` and derived variables. Champagne on ivory is
decorative or large text only (contrast 1.8:1); on burgundy or plum it is fine for text.

## Type
- Headings: `font-display` (Fraunces on `/en`, Amiri on `/ar`), bold, burgundy. Page title `text-4xl` to `text-6xl`.
- Body: IBM Plex Sans Arabic. Muted text uses `text-muted-foreground`.
- Card text on paper: Amiri (ar) and Fraunces italic (en). The platform name in the footer: AURA in Fraunces 600 capitals (letter-spacing 0.14em, always ltr) with "أورا" and the slogan in Reem Kufi.
- Numbers go through `lib/format.ts` (Latin digits, `₪`), wrapped in `<bdi>`.

## Shape and surface
- Cards: 1px warm border, `0.35rem` radius, `bg-card`, no heavy shadow.
- Filters and tags: cut corners made with `clip-path` on pseudo layers, so the focus outline of the control is never clipped.
- Dark panels: `rounded-[0.35rem]`, soft large shadow.
- Section ornament: the champagne ribbon (`Ribbon`) or a thin champagne line.

## Layout and spacing
- Container `max-w-7xl`, side padding `px-5 md:px-10`, the same on every page.
- Section rhythm: `py-16 md:py-24`, heading block then content 24-40px below.
- Grids: 3 columns on desktop, 2 on phones for cards; 70/30 or 2/1 for page plus summary.
- Touch targets 44px at least. Images always have a fixed ratio.

## Components
- Primary button: burgundy pill (`btn btn-primary`). Secondary: thin burgundy underline link with an arrow that follows the reading direction (`rtl:rotate-180`).
- Price: live text on `price-tag.webp` (`.gift-price`). Badge: small ivory pill, only if the data has one.
- Disclosure: native `details/summary` with a chevron.
- Focus: 2px `--ring` outline with offset, always visible.

## Motion
- Slow and quiet: 0.5-0.7s, `--ease-luxe`. Reveal on scroll with `Reveal` (both directions).
- Everything stops or shortens with `prefers-reduced-motion`. No custom cursor.

## Header and footer (home-header-footer-refresh)

- Header: fixed and always visible. Transparent at the top, ivory with a thin champagne edge, blur and shadow after
  8px of scroll; it shrinks from `--header-full` (4rem) to `--header-compact` (3.25rem) inside a slot that keeps the
  full height, so nothing moves. The hero reads `--hdr: var(--header-full)`.
- Logo files: `public/brand/aura-logo.svg` (header; burgundy and gold, for light surfaces only),
  `aura-mark.svg` (monogram, light surfaces and favicon) and `aura-mark-light.svg` (cream letter, for dark surfaces).
- Footer = a sealed envelope: `--footer-bg-1` (lighter corner, from `--footer-lift`), `--footer-bg-2` (70% burgundy +
  black), `--footer-flap` (60% burgundy + black). `--footer-lift`: 6% soft, 12% medium (default), 22% strong.
