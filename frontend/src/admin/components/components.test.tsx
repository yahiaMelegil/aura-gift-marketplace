import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { DataTable } from './DataTable'
import { SortableList } from './SortableList'
import { StatusBadge } from './StatusBadge'
import { ToastProvider } from './Toast'
import { VisibilityToggle } from './VisibilityToggle'

const rows = [
  { id: 1, name: 'الأول' },
  { id: 2, name: 'الثاني' },
  { id: 3, name: 'الثالث' },
]

function Where() {
  return <p data-testid="where">{useLocation().search}</p>
}

describe('DataTable', () => {
  const table = (props: Partial<Parameters<typeof DataTable<(typeof rows)[0]>>[0]> = {}) =>
    render(
      <MemoryRouter initialEntries={['/?page=2']}>
        <DataTable
          caption="قائمة"
          columns={[{ key: 'name', header: 'الاسم', cell: (row) => row.name }]}
          rows={rows}
          getKey={(row) => row.id}
          lastPage={3}
          {...props}
        />
        <Where />
      </MemoryRouter>,
    )

  it('keeps the page and the search in the address', async () => {
    const user = userEvent.setup()
    table()

    expect(screen.getByRole('table', { name: 'قائمة' })).toBeInTheDocument()
    expect(screen.getByText('صفحة 2 من 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'التالي' }))
    expect(screen.getByTestId('where')).toHaveTextContent('?page=3')

    await user.type(screen.getByRole('searchbox', { name: 'بحث' }), 'ab')
    expect(screen.getByTestId('where')).toHaveTextContent('?search=ab')
  })

  it('says when there is nothing, and offers a retry on an error', async () => {
    const onRetry = vi.fn()
    table({ rows: [] }).unmount()
    const first = table({ rows: [] })
    expect(screen.getByText('لا توجد نتائج.')).toBeInTheDocument()
    first.unmount()

    table({ error: 'تعذّر', onRetry })
    expect(screen.getByRole('alert')).toHaveTextContent('تعذّر')
    await userEvent.setup().click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(onRetry).toHaveBeenCalled()
  })
})

describe('SortableList', () => {
  const list = (onReorder: (items: typeof rows) => void) =>
    render(
      <SortableList
        label="الترتيب"
        items={rows}
        getKey={(row) => row.id}
        getName={(row) => row.name}
        onReorder={onReorder}
      >
        {(row) => row.name}
      </SortableList>,
    )

  it('moves an item with the buttons and announces where it went', async () => {
    const onReorder = vi.fn()
    list(onReorder)

    expect(screen.getByRole('button', { name: 'تحريك الأول لأعلى' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'تحريك الثالث لأسفل' })).toBeDisabled()
    await userEvent.setup().click(screen.getByRole('button', { name: 'تحريك الأول لأسفل' }))

    expect(onReorder).toHaveBeenCalledWith([rows[1], rows[0], rows[2]])
    expect(screen.getByText('الأول صار بالموضع 2 من 3.')).toBeInTheDocument()
  })

  it('moves an item by dragging it onto another', () => {
    const onReorder = vi.fn()
    list(onReorder)
    const items = screen.getAllByRole('listitem')

    fireEvent.dragStart(items[2])
    fireEvent.drop(items[0])

    expect(onReorder).toHaveBeenCalledWith([rows[2], rows[0], rows[1]])
  })
})

describe('VisibilityToggle and StatusBadge', () => {
  it('flips at once and flips back when the server refuses', async () => {
    let refuse: () => void = () => {}
    const onChange = vi.fn(
      () => new Promise((_, reject) => (refuse = () => reject(new Error('no')))),
    )
    render(
      <ToastProvider>
        <VisibilityToggle visible label="الرابط" onChange={onChange} />
        <StatusBadge tone="good">ظاهر الآن</StatusBadge>
      </ToastProvider>,
    )
    const toggle = screen.getByRole('switch', { name: 'إظهار الرابط' })

    await userEvent.setup().click(toggle)
    expect(onChange).toHaveBeenCalledWith(false)
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    refuse()
    expect(await screen.findByText(/حدث خطأ غير متوقع/)).toBeInTheDocument()
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText('ظاهر الآن')).toBeInTheDocument()
  })
})
