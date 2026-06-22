export function LoadingState({
  label = 'Loading...',
}: {
  label?: string
}) {
  return (
    <div className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5 p-6">
      <div className="mb-3 text-sm font-medium text-slate-700">{label}</div>
      <div className="space-y-3">
        <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
        <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  )
}

