import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { getMenuLinks, saveMenuLink } from '../api/menus'
import type { MenuLink } from '../api/types'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { MENUS_KEY } from '../resources/menuKeys'
import { menuLinkSchema, menuLinkSections } from '../resources/menuLink'
import { NotFoundPage } from './NotFoundPage'

export function MenuLinkPage() {
  const { id } = useParams()
  useAdminTitle(t.menus.name)
  const client = useQueryClient()
  const { data, isPending } = useQuery({
    queryKey: MENUS_KEY,
    queryFn: ({ signal }) => getMenuLinks(signal),
    refetchOnWindowFocus: false,
  })
  const link = data?.find((item) => String(item.id) === id)

  if (isPending) return <p role="status">{t.loading}</p>
  if (!link) return <NotFoundPage />

  return (
    <>
      <Link to="/admin/menus" className="admin-btn admin-btn-quiet mb-4">
        <ArrowRight aria-hidden className="size-4" />
        {t.menus.back}
      </Link>
      <h1 className="mb-1 font-serif text-3xl font-bold">{link.label.ar}</h1>
      <p className="mb-6 text-muted-foreground">{t.menus[link.location]}</p>

      <ResourceForm
        key={link.id}
        schema={menuLinkSchema}
        defaultValues={{ label: link.label }}
        onSave={async ({ label }) => {
          // updated_at goes back as it was read: the server answers 409 if someone saved in between.
          const stored = await saveMenuLink({ ...link, label })
          client.setQueryData<MenuLink[]>(MENUS_KEY, (all) =>
            all?.map((item) => (item.id === stored.id ? stored : item)),
          )
          return { label: stored.label }
        }}
      >
        <ResourceFields sections={menuLinkSections} />
      </ResourceForm>
    </>
  )
}
