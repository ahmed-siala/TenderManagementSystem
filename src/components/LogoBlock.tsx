const PROJECT_NAME = 'Integrated Project Tender Platform'

export function LogoBlock({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white shadow-sm ring-1 ring-slate-900/20">
        {/* Simple premium mark (no external asset needed) */}
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 12c3-7 13-7 16 0-3 7-13 7-16 0Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-semibold text-slate-900">
            {PROJECT_NAME}
          </div>
          <div className="text-xs text-slate-500">Tender / Procurement System</div>
        </div>
      )}
    </div>
  )
}

