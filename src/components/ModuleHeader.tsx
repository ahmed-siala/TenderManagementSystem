import type { ReactNode } from 'react'

export function ModuleHeader({
  title,
  description,
  actionLabel = 'Add New',
  onAction,
  rightSlot,
}: {
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  rightSlot?: ReactNode
}) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4 rounded-[26px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        ) : null}
      </div>

      {rightSlot ? (
        rightSlot
      ) : (
        <button
          type="button"
          onClick={onAction ?? (() => alert(`${actionLabel} clicked`))}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(37,99,235,0.22)] transition hover:bg-[#1d4ed8]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}