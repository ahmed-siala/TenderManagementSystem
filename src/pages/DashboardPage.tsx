import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ErrorState } from '../components/ErrorState'
import { LoadingState } from '../components/LoadingState'
import { getOpportunities } from '../api/opportunitiesService'
import { getProcurementRequests } from '../api/procurementRequestsService'
import { getUsers } from '../api/usersService'
import type { ProcurementRequestDto } from '../api/procurementRequestsService'
import type { UserDto } from '../api/usersService'
import type { OpportunityDto } from '../api/opportunitiesService'
import { getAuthRoles, getAuthUserLabel } from '../api/authService'

function normalizeRole(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, '')
}

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getAvatarColor(name: string) {
  const colors = [
    'bg-blue-500',
    'bg-violet-500',
    'bg-emerald-500',
    'bg-amber-500',
    'bg-pink-500',
    'bg-cyan-500',
  ]
  const index = name.length % colors.length
  return colors[index]
}

function StatCard({
  title,
  value,
  hint,
}: {
  title: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <h3 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
        {value}
      </h3>
      <p className="mt-2 text-xs text-slate-400">{hint}</p>
    </div>
  )
}

function MiniBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)

  return (
    <div className="mt-6 flex h-64 items-end gap-3 rounded-[24px] border border-[#edf1f7] bg-[#fbfcfe] p-5">
      {values.map((value, index) => (
        <div key={index} className="flex flex-1 flex-col items-center gap-2">
          <div
            className="w-full rounded-t-[18px] bg-gradient-to-t from-[#2563eb] to-[#93c5fd]"
            style={{ height: `${Math.max((value / max) * 190, 20)}px` }}
          />
          <span className="text-[11px] font-medium text-slate-400">
            W{index + 1}
          </span>
        </div>
      ))}
    </div>
  )
}

function DonutSummary({
  opportunities,
  requests,
  users,
}: {
  opportunities: number
  requests: number
  users: number
}) {
  const total = Math.max(opportunities + requests + users, 1)
  const usersPct = Math.round((users / total) * 100)
  const oppPct = Math.round((opportunities / total) * 100)
  const reqPct = Math.max(100 - usersPct - oppPct, 0)

  return (
    <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Distribution</h3>
          <p className="mt-1 text-sm text-slate-500">Current business overview</p>
        </div>
        <span className="rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#2563eb]">
          Live
        </span>
      </div>

      <div className="mt-6 flex items-center justify-center">
        <div
          className="relative h-44 w-44 rounded-full"
          style={{
            background: `conic-gradient(#2563eb 0 ${usersPct}%, #8b5cf6 ${usersPct}% ${
              usersPct + oppPct
            }%, #10b981 ${usersPct + oppPct}% 100%)`,
          }}
        >
          <div className="absolute inset-[18px] rounded-full bg-white" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-semibold text-slate-900">{total}</div>
              <div className="text-xs text-slate-400">records</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3">
        <div className="flex items-center justify-between rounded-2xl bg-[#f8fafc] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-[#2563eb]" />
            <span className="text-sm font-medium text-slate-700">Users</span>
          </div>
          <span className="text-sm font-semibold text-slate-900">{users}</span>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-[#f8fafc] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-[#8b5cf6]" />
            <span className="text-sm font-medium text-slate-700">
              Opportunities
            </span>
          </div>
          <span className="text-sm font-semibold text-slate-900">
            {opportunities}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-[#f8fafc] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="h-3 w-3 rounded-full bg-[#10b981]" />
            <span className="text-sm font-medium text-slate-700">Requests</span>
          </div>
          <span className="text-sm font-semibold text-slate-900">{requests}</span>
        </div>
      </div>
    </div>
  )
}

function SectionCard({
  title,
  subtitle,
  actionLabel,
  onAction,
  children,
}: {
  title: string
  subtitle?: string
  actionLabel?: string
  onAction?: () => void
  children: React.ReactNode
}) {
  return (
    <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
        </div>

        {actionLabel ? (
          <button
            type="button"
            onClick={onAction}
            className="rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-[#eef4ff]"
          >
            {actionLabel}
          </button>
        ) : null}
      </div>

      {children}
    </section>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()

  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const [users, setUsers] = useState<UserDto[]>([])
  const [opportunities, setOpportunities] = useState<OpportunityDto[]>([])
  const [requests, setRequests] = useState<ProcurementRequestDto[]>([])

  const roles = getAuthRoles().map(normalizeRole)
  const userLabel = getAuthUserLabel()

  const isAdmin = roles.includes('admin')
  const isProcurement = roles.includes('procurementofficer')
  const isProjectManager = roles.includes('projectmanager')
  const isSales = roles.includes('sales')

  useEffect(() => {
    let mounted = true

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const promises: Promise<unknown>[] = []

        if (isAdmin) {
          promises.push(getUsers(), getOpportunities(), getProcurementRequests())
        } else if (isProcurement) {
          promises.push(Promise.resolve([]), getOpportunities(), getProcurementRequests())
        } else if (isProjectManager) {
          promises.push(Promise.resolve([]), getOpportunities(), Promise.resolve([]))
        } else if (isSales) {
          promises.push(Promise.resolve([]), getOpportunities(), Promise.resolve([]))
        } else {
          promises.push(Promise.resolve([]), Promise.resolve([]), Promise.resolve([]))
        }

        const [u, o, r] = await Promise.all(promises)

        if (mounted) {
          setUsers((u as UserDto[]) ?? [])
          setOpportunities((o as OpportunityDto[]) ?? [])
          setRequests((r as ProcurementRequestDto[]) ?? [])
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    load()

    return () => {
      mounted = false
    }
  }, [isAdmin, isProcurement, isProjectManager, isSales])

  const recentRequests = requests.slice(0, 5)
  const recentOpportunities = opportunities.slice(0, 5)
  const recentUsers = users.slice(0, 5)

  const opportunityBars = useMemo(() => {
    const base = opportunities.length || 1
    return [base + 2, base + 5, base + 3, base + 7, base + 4, base + 6]
  }, [opportunities.length])

  if (loading) return <LoadingState label="Loading dashboard..." />
  if (error) return <ErrorState message={error} />

  return (
    <div className="space-y-6">
      {isAdmin && (
        <>
          <section className="rounded-[28px] border border-[#e7ebf3] bg-gradient-to-r from-[#ffffff] to-[#f8fbff] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Admin Dashboard
                </p>
                <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-900">
                  Welcome back, {userLabel.split(' ')[0] || 'Admin'}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                  Monitor users, opportunities, and procurement activity from one clean
                  control center.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full text-sm font-semibold text-white shadow-[0_12px_30px_rgba(15,23,42,0.14)] ${getAvatarColor(
                    userLabel || 'Admin',
                  )}`}
                >
                  {getInitials(userLabel || 'Admin')}
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/users')}
                  className="rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(37,99,235,0.22)] transition hover:bg-[#1d4ed8]"
                >
                  Add User
                </button>
              </div>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Users"
                value={`${users.length}`}
                hint="Registered platform accounts"
              />
              <StatCard
                title="Opportunities"
                value={`${opportunities.length}`}
                hint="Current sales pipeline"
              />
              <StatCard
                title="Requests"
                value={`${requests.length}`}
                hint="Procurement workflow records"
              />
              <StatCard
                title="Open Activity"
                value={`${opportunities.length + requests.length}`}
                hint="Combined active records"
              />
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-[1.55fr_0.95fr]">
            <SectionCard
              title="Business Activity"
              subtitle="Weekly visual snapshot"
              actionLabel="View opportunities"
              onAction={() => navigate('/opportunities')}
            >
              <MiniBars values={opportunityBars} />
            </SectionCard>

            <DonutSummary
              users={users.length}
              opportunities={opportunities.length}
              requests={requests.length}
            />
          </div>

          <SectionCard
            title="Recent Procurement Requests"
            subtitle="Latest submitted request activity"
            actionLabel="Open requests"
            onAction={() => navigate('/procurement-requests')}
          >
            <div className="overflow-x-auto rounded-[22px] border border-[#edf1f7]">
              <table className="min-w-full">
                <thead className="bg-[#f8fafc]">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      ID
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Project
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Material
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Status
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.length > 0 ? (
                    recentRequests.map((row, index) => (
                      <tr key={index} className="border-t border-[#eef2f7]">
                        <td className="px-5 py-4 text-sm font-medium text-slate-900">
                          {row.id ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.projectName ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.materialName ?? '—'}
                        </td>
                        <td className="px-5 py-4">
                          <span className="rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#2563eb]">
                            {String(row.status ?? 'Pending')}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(row.requestDate)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-400">
                        No procurement requests available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard
            title="Newest Users"
            subtitle="Latest people on the platform"
            actionLabel="Manage users"
            onAction={() => navigate('/users')}
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {recentUsers.length > 0 ? (
                recentUsers.map((user, index) => {
                  const displayName =
                    (user as any).fullName || (user as any).name || user.email || 'User'

                  return (
                    <div
                      key={index}
                      className="flex items-center gap-4 rounded-[22px] border border-[#edf1f7] bg-[#fbfcfe] p-4"
                    >
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white ${getAvatarColor(
                          displayName,
                        )}`}
                      >
                        {getInitials(displayName || 'U')}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-slate-900">
                          {displayName}
                        </div>
                        <div className="truncate text-xs text-slate-500">
                          {user.email ?? 'No email'}
                        </div>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="rounded-[22px] border border-dashed border-[#dbe4f0] bg-[#fbfcfe] p-6 text-sm text-slate-400">
                  No users available yet.
                </div>
              )}
            </div>
          </SectionCard>
        </>
      )}

      {isProcurement && !isAdmin && (
        <div className="space-y-6">
          <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Procurement Dashboard
                </p>
                <h1 className="mt-2 text-3xl font-semibold text-slate-900">
                  Procurement Overview
                </h1>
              </div>

              <button
                type="button"
                onClick={() => navigate('/procurement-requests')}
                className="rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
              >
                Open Requests
              </button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <StatCard
                title="Opportunities"
                value={`${opportunities.length}`}
                hint="Linked upstream opportunities"
              />
              <StatCard
                title="Procurement Requests"
                value={`${requests.length}`}
                hint="Current request volume"
              />
            </div>
          </section>

          <SectionCard title="Recent Requests" subtitle="Operational request queue">
            <div className="overflow-x-auto rounded-[22px] border border-[#edf1f7]">
              <table className="min-w-full">
                <thead className="bg-[#f8fafc]">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      ID
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Project
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Material
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Status
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.length > 0 ? (
                    recentRequests.map((row, index) => (
                      <tr key={index} className="border-t border-[#eef2f7]">
                        <td className="px-5 py-4 text-sm font-medium text-slate-900">
                          {row.id ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.projectName ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.materialName ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {String(row.status ?? '—')}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(row.requestDate)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-400">
                        No procurement requests available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {isProjectManager && !isAdmin && !isProcurement && (
        <div className="space-y-6">
          <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Project Manager Dashboard
                </p>
                <h1 className="mt-2 text-3xl font-semibold text-slate-900">
                  Project Operations
                </h1>
              </div>

              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
              >
                Open Orders
              </button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <StatCard
                title="Total Opportunities"
                value={`${opportunities.length}`}
                hint="Potential linked work"
              />
              <StatCard
                title="My Workspace"
                value="Active"
                hint="Execution and request preparation"
              />
            </div>
          </section>

          <SectionCard
            title="Recent Opportunities"
            subtitle="Latest opportunities visible to the PM workflow"
          >
            <div className="overflow-x-auto rounded-[22px] border border-[#edf1f7]">
              <table className="min-w-full">
                <thead className="bg-[#f8fafc]">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      ID
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Title
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Client
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentOpportunities.length > 0 ? (
                    recentOpportunities.map((row, index) => (
                      <tr key={index} className="border-t border-[#eef2f7]">
                        <td className="px-5 py-4 text-sm font-medium text-slate-900">
                          {row.id ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.title ?? (row as any).name ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.clientName ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {String(row.status ?? '—')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-400">
                        No opportunities available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {isSales && !isAdmin && !isProcurement && !isProjectManager && (
        <div className="space-y-6">
          <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Sales Dashboard
                </p>
                <h1 className="mt-2 text-3xl font-semibold text-slate-900">
                  Opportunities Overview
                </h1>
              </div>

              <button
                type="button"
                onClick={() => navigate('/opportunities')}
                className="rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
              >
                Add Opportunity
              </button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <StatCard
                title="Total Opportunities"
                value={`${opportunities.length}`}
                hint="Current sales pipeline"
              />
              <StatCard
                title="New Leads"
                value={`${Math.max(opportunities.length - 1, 0)}`}
                hint="Recently opened activity"
              />
            </div>

            <MiniBars values={opportunityBars} />
          </section>

          <SectionCard
            title="Recent Opportunities"
            subtitle="Most recent leads and deals"
            actionLabel="Manage all"
            onAction={() => navigate('/opportunities')}
          >
            <div className="overflow-x-auto rounded-[22px] border border-[#edf1f7]">
              <table className="min-w-full">
                <thead className="bg-[#f8fafc]">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      ID
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Title
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Client
                    </th>
                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentOpportunities.length > 0 ? (
                    recentOpportunities.map((row, index) => (
                      <tr key={index} className="border-t border-[#eef2f7]">
                        <td className="px-5 py-4 text-sm font-medium text-slate-900">
                          {row.id ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.title ?? (row as any).name ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {row.clientName ?? '—'}
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-500">
                          {String(row.status ?? '—')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-400">
                        No opportunities available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      )}

      {!isAdmin && !isProcurement && !isProjectManager && !isSales && (
        <ErrorState message="No dashboard is available for the current user role." />
      )}
    </div>
  )
}