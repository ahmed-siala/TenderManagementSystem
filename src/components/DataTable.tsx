import type { ReactNode } from 'react'

export type DataTableColumn<T> = {
  header: string
  render: (row: T) => ReactNode
  className?: string
}

export function DataTable<T>({
  title,
  columns,
  rows,
  keyExtractor,
  emptyMessage = 'No records found.',
  rightSlot,
}: {
  title?: string
  columns: DataTableColumn<T>[]
  rows: T[]
  keyExtractor?: (row: T, index: number) => string | number
  emptyMessage?: string
  rightSlot?: ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-[26px] border border-[#e7ebf3] bg-white shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
      {(title || rightSlot) && (
        <div className="flex items-center justify-between gap-3 border-b border-[#eef2f7] px-6 py-5">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            ) : (
              <span />
            )}
          </div>
          {rightSlot}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-[#f8fafc]">
            <tr>
              {columns.map((c, idx) => (
                <th
                  key={`${c.header}-${idx}`}
                  className={`px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 ${c.className ?? ''}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="bg-white">
            {rows.length === 0 ? (
              <tr>
                <td
                  className="px-6 py-12 text-center text-sm text-slate-400"
                  colSpan={columns.length}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr
                  key={keyExtractor ? keyExtractor(row, index) : index}
                  className="border-t border-[#eef2f7] text-slate-700 transition hover:bg-[#fafcff]"
                >
                  {columns.map((c, idx) => (
                    <td
                      key={idx}
                      className={`px-6 py-4 text-sm ${c.className ?? ''}`}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}