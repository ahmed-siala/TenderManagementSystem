export function ChartPlaceholder({ title }: { title: string }) {
  return (
    <div className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <span className="text-xs font-medium text-slate-500">Preview</span>
      </div>
      <div className="mt-4 h-44 rounded-xl bg-gradient-to-b from-slate-50 to-white ring-1 ring-slate-100 flex items-center justify-center">
        <span className="text-sm font-medium text-slate-400">
          Chart Placeholder
        </span>
      </div>
    </div>
  )
}

