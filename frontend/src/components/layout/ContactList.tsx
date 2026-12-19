import { Mail, MessageCircle, Phone } from 'lucide-react'
import { useSiteSettings } from '../../hooks/useSiteSettings'
import { InstagramIcon } from '../brand/InstagramIcon'

const digits = (value: string) => value.replace(/\D/g, '')

/** Shows only the contact details that have a value. */
export function ContactList({ className }: { className?: string }) {
  const { phone, email, instagram, whatsapp } = useSiteSettings()
  const items = [
    { value: phone, href: `tel:${phone.replace(/\s/g, '')}`, Icon: Phone },
    { value: whatsapp, href: `https://wa.me/${digits(whatsapp)}`, Icon: MessageCircle },
    { value: email, href: `mailto:${email}`, Icon: Mail },
    {
      value: instagram,
      href: `https://instagram.com/${instagram.replace(/^@/, '')}`,
      Icon: InstagramIcon,
    },
  ].filter((item) => item.value)

  if (items.length === 0) return null

  return (
    <ul className={className}>
      {items.map(({ value, href, Icon }) => (
        <li key={href}>
          <a
            href={href}
            className="flex min-h-11 items-center gap-3 text-sidebar-foreground transition-colors hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary"
          >
            <Icon className="h-4 w-4 text-secondary" aria-hidden="true" />
            <span dir="ltr">{value}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
