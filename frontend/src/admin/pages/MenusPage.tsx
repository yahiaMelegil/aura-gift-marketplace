import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { getMenuLinks, reorderMenuLinks, setMenuLinkVisibility } from '../api/menus'
import type { MenuLink, MenuLocation } from '../api/types'
import { SortableList } from '../components/SortableList'
import { useToast } from '../components/toastContext'
import { VisibilityToggle } from '../components/VisibilityToggle'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { MENUS_KEY } from '../resources/menuKeys'

const LOCATIONS: MenuLocation[] = ['header', 'footer']

export function MenusPage() {
  useAdminTitle(t.menus.title)
  const client = useQueryClient()
  const toast = useToast()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: MENUS_KEY,
    queryFn: ({ signal }) => getMenuLinks(signal),
  })

  // The new order shows at once and goes back if the server refuses it.
  const reorder = useMutation({
    mutationFn: (links: MenuLink[]) => reorderMenuLinks(links.map((link) => link.id)),
    onMutate: async (links) => {
      await client.cancelQueries({ queryKey: MENUS_KEY })
      const before = client.getQueryData<MenuLink[]>(MENUS_KEY)
      client.setQueryData(MENUS_KEY, links)
      return { before }
    },
    onSuccess: () => toast.success(t.menus.ordered),
    onError: (failure, _links, context) => {
      client.setQueryData(MENUS_KEY, context?.before)
      toast.error(failure instanceof ApiError ? failure.message : t.errors.server)
    },
    onSettled: () => client.invalidateQueries({ queryKey: MENUS_KEY }),
  })

  const toggle = async (link: MenuLink, visible: boolean) => {
    const stored = await setMenuLinkVisibility(link.id, visible)
    client.setQueryData<MenuLink[]>(MENUS_KEY, (all) =>
      all?.map((item) => (item.id === stored.id ? stored : item)),
    )
  }

  return (
    <>
      <h1 className="font-serif text-3xl font-bold">{t.menus.title}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">{t.menus.intro}</p>

      {isPending && <p role="status">{t.loading}</p>}

      {error && !data && (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4">
          <p className="text-sm text-destructive">
            {error instanceof ApiError ? error.message : t.errors.server}
          </p>
          <button
            type="button"
            className="admin-btn admin-btn-quiet mt-3"
            onClick={() => void refetch()}
          >
            {t.unreachable.retry}
          </button>
        </div>
      )}

      {data && (
        <div className="grid gap-6 xl:grid-cols-2">
          {LOCATIONS.map((location) => (
            <section
              key={location}
              className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6"
            >
              <h2 className="mb-4 font-serif text-xl font-bold text-primary">
                {t.menus[location]}
              </h2>
              <SortableList
                label={t.menus[location]}
                items={data.filter((link) => link.location === location)}
                getKey={(link) => link.id}
                getName={(link) => link.label.ar}
                disabled={reorder.isPending}
                onReorder={(ordered) =>
                  reorder.mutate(
                    LOCATIONS.flatMap((other) =>
                      other === location ? ordered : data.filter((link) => link.location === other),
                    ),
                  )
                }
              >
                {(link) => (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="min-w-32 flex-1">
                      <p className="font-medium">{link.label.ar}</p>
                      <p className="text-xs text-muted-foreground" dir="ltr" lang="en">
                        {link.label.en}
                      </p>
                    </div>
                    <VisibilityToggle
                      visible={link.is_visible}
                      label={`${link.label.ar} (${t.menus[location]})`}
                      onChange={(visible) => toggle(link, visible)}
                    />
                    <Link
                      to={`/admin/menus/${link.id}`}
                      className="admin-btn admin-btn-quiet"
                      aria-label={t.menus.editOf(`${link.label.ar} (${t.menus[location]})`)}
                    >
                      <Pencil aria-hidden className="size-4" />
                      {t.menus.edit}
                    </Link>
                  </div>
                )}
              </SortableList>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
