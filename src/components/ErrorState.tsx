export function ErrorState({
  title = 'Something went wrong',
  message,
}: {
  title?: string
  message?: string
}) {
  return (
    <div className="rounded-2xl bg-red-50 px-5 py-4 shadow-sm ring-1 ring-red-100">
      <div className="text-sm font-semibold text-red-800">{title}</div>
      {message ? <div className="mt-1 text-sm text-red-700">{message}</div> : null}
    </div>
  )
}

