import { useLocation } from 'react-router-dom'
import { getAuthEmail, getAuthUserLabel, logout } from '../api/authService'

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/users': 'Users',
  '/units': 'Units',
  '/opportunities': 'Opportunities',
  '/quotes': 'Quotes',
  '/projects': 'Projects',
  '/procurement-requests': 'Purchase Requests',
  '/purchase-orders': 'Purchase Orders',
  '/stock-entries': 'Stock Entries',
  '/transfers': 'Transfers',
  '/procurement-validations': 'Procurement Validation',
  '/executions': 'Execution',
  '/invoices': 'Invoices',
}

export function Topbar() {
  const location = useLocation()
  const title = routeTitles[location.pathname] ?? 'Dashboard'

  const email = getAuthEmail()
  const userLabel = getAuthUserLabel()

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[#e7ebf3] bg-white/90 px-5 py-4 backdrop-blur md:px-8">
      <div className="min-w-0">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Workspace
        </div>
        <div className="mt-1 truncate text-[26px] font-semibold tracking-tight text-slate-900">
          {title}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-3 rounded-2xl border border-[#e7ebf3] bg-[#fbfcfe] px-3 py-2 shadow-[0_8px_22px_rgba(15,23,42,0.04)]">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-[#2563eb] text-sm font-semibold text-white shadow-[0_10px_24px_rgba(37,99,235,0.28)]">
            {(userLabel ?? 'A').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-slate-900">
              {userLabel}
            </div>
            <div className="truncate text-xs text-slate-500">
              {email ?? ''}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => logout()}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#ef4444] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(239,68,68,0.22)] transition hover:bg-[#dc2626] focus:outline-none"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 17l5-5-5-5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M15 12H3"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M21 3v18"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          Logout
        </button>
      </div>
    </header>
  )
}