import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { LogoBlock } from './LogoBlock'
import { getAuthRoles } from '../api/authService'

type NavItem = {
  to: string
  label: string
  icon: ReactNode
  visible: boolean
}

function normalizeRole(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, '')
}

export function Sidebar() {
  const roles = getAuthRoles().map(normalizeRole)

  const isAdmin = roles.some((r) => r.includes('admin'))
  const isProcurement = roles.some(
    (r) => r.includes('procurement') || r.includes('purchasing'),
  )
  const isProjectManager = roles.some((r) => r.includes('projectmanager'))
  const isSales = roles.some((r) => r.includes('sales'))

  const items: NavItem[] = [
    {
      to: '/',
      label: 'Dashboard',
      visible: true,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M4 13.5V20h6.5v-6.5H4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M13.5 4H20v6.5h-6.5V4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M13.5 13.5H20V20h-6.5v-6.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M4 4h6.5v6.5H4V4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      to: '/users',
      label: 'Users',
      visible: isAdmin,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M16 21v-1.4c0-1.2-.9-2.2-2.1-2.4a16 16 0 0 0-3.8 0C8.9 17.4 8 18.4 8 19.6V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      ),
    },
    {
      to: '/opportunities',
      label: 'Opportunities',
      visible: isAdmin || isSales,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M8 13h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 9h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 21h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      to: '/quotes',
      label: 'Quotes',
      visible: isAdmin || isSales,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M7 3h8l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M15 3v4h4" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 12h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 16h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      to: '/orders',
      label: 'Orders',
      visible: isAdmin || isSales || isProjectManager,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M7 3h10v18l-2-1-2 1-2-1-2 1-2-1-2 1V3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 8h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 12h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      to: '/projects',
      label: 'Projects',
      visible: isAdmin || isProjectManager,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M4 20h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 20V8l6-4 6 4v12" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 12h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 16h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      to: '/procurement-requests',
      label: 'Procurement Requests',
      visible: isAdmin || isProjectManager || isProcurement,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M7 11h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M7 15h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 3h12a2 2 0 0 1 2 2v14l-4-2-4 2-4-2-4 2V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      to: '/purchase-orders',
      label: 'Purchase Orders',
      visible: isAdmin || isProcurement,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M5 5h11l3 3v11H5V5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M16 5v3h3" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M8 12h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8 16h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      to: '/stock-entries',
      label: 'Stock Entries',
      visible: isAdmin || isProcurement,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M4 7l8-4 8 4-8 4-8-4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M4 12l8 4 8-4" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M4 17l8 4 8-4" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      to: '/transfers',
      label: 'Transfers',
      visible: isAdmin || isProcurement,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M7 7h10M7 12h10M7 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      to: '/procurement-validations',
      label: 'Procurement Validation',
      visible: isAdmin || isProcurement,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      to: '/executions',
      label: 'Execution',
      visible: isAdmin || isProjectManager,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M8 7h8M8 12h8M8 17h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      to: '/invoices',
      label: 'Invoices',
      visible: isAdmin || isSales,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M7 3h10v18l-2-1-2 1-2-1-2 1-2-1-2 1V3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 8h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 12h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
  ]

  const visibleItems = items.filter((item) => item.visible)

  return (
    <aside className="w-full border-b border-[#e7ebf3] bg-[#fbfcfe] lg:w-72 lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between border-b border-[#eef2f7] px-5 py-5 lg:flex-col lg:items-start lg:gap-4">
        <LogoBlock compact />
      </div>

      <nav className="p-3">
        <div className="space-y-1.5">
          {visibleItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                [
                  'group flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-[#eef4ff] text-[#2563eb] shadow-sm'
                    : 'text-slate-600 hover:bg-[#f4f7fb] hover:text-slate-900',
                ].join(' ')
              }
            >
              <span
                className={[
                  'inline-flex h-10 w-10 items-center justify-center rounded-2xl border transition-all',
                  'border-[#e6eaf2] bg-white text-slate-500 shadow-[0_6px_18px_rgba(15,23,42,0.04)]',
                  'group-hover:text-slate-900',
                ].join(' ')}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </aside>
  )
}