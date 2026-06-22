import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../components/DataTable'
import { ErrorState } from '../components/ErrorState'
import { LoadingState } from '../components/LoadingState'
import { ModuleHeader } from '../components/ModuleHeader'
import { getUsers, type UserDto } from '../api/usersService'

function getStatusLabel(row: UserDto) {
  const anyRow = row as Record<string, unknown>

  if (typeof anyRow.isActive === 'boolean') {
    return anyRow.isActive ? 'Active' : 'Inactive'
  }

  if (typeof anyRow.status === 'string' && anyRow.status.trim()) {
    return anyRow.status
  }

  return '—'
}

function getRoleLabel(row: UserDto) {
  const anyRow = row as Record<string, unknown>

  if (Array.isArray(anyRow.roles) && anyRow.roles.length > 0) {
    return anyRow.roles.map(String).join(', ')
  }

  if (typeof anyRow.role === 'string' && anyRow.role.trim()) {
    return anyRow.role
  }

  return '—'
}

function getInitials(name?: string) {
  if (!name) return 'U'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getAvatarColor(seed: string) {
  const colors = [
    'bg-blue-100 text-blue-700',
    'bg-violet-100 text-violet-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
  ]

  const index = seed.length % colors.length
  return colors[index]
}

export default function UsersPage() {
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<UserDto[]>([])

  useEffect(() => {
    let mounted = true

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const data = await getUsers()
        if (!mounted) return
        setRows(data)
      } catch (err) {
        if (!mounted) return
        setError(err instanceof Error ? err.message : 'Failed to load users.')
      } finally {
        if (mounted) setLoading(false)
      }
    }

    load()

    return () => {
      mounted = false
    }
  }, [])

  const activeCount = useMemo(() => {
    return rows.filter((row) => getStatusLabel(row).toLowerCase() === 'active').length
  }, [rows])

  const inactiveCount = useMemo(() => {
    return rows.filter((row) => getStatusLabel(row).toLowerCase() !== 'active').length
  }, [rows])

  if (loading) return <LoadingState label="Loading users..." />
  if (error) return <ErrorState message={error} />

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Users Management"
        description="Monitor platform users, roles, and activity in one workspace."
        actionLabel="Add User"
        onAction={() => alert('Add User clicked')}
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Users</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{rows.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Active</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{activeCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Inactive</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{inactiveCount}</h3>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.slice(0, 6).map((row, index) => {
          const status = getStatusLabel(row)
          const role = getRoleLabel(row)
          const active = status.toLowerCase() === 'active'

          return (
            <div
              key={row.id ?? index}
              className="rounded-[28px] border border-[#e8ebf3] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.05)]"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl text-sm font-semibold ${getAvatarColor(
                    row.fullName ?? row.email ?? String(index),
                  )}`}
                >
                  {getInitials(row.fullName ?? row.email ?? 'User')}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-slate-900">
                      {row.fullName ?? '—'}
                    </h3>
                    <span
                      className={[
                        'rounded-full px-3 py-1 text-xs font-semibold',
                        active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600',
                      ].join(' ')}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="mt-1 truncate text-sm text-slate-500">
                    {row.email ?? '—'}
                  </p>

                  <div className="mt-4 rounded-2xl bg-[#f8fafc] p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Role
                    </p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {role}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <DataTable<UserDto>
        title="Users Directory"
        columns={[
          {
            header: 'User',
            render: (row) => (
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-xs font-semibold ${getAvatarColor(
                    row.fullName ?? row.email ?? 'U',
                  )}`}
                >
                  {getInitials(row.fullName ?? row.email ?? 'User')}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-medium text-slate-900">
                    {row.fullName ?? '—'}
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {row.id ?? '—'}
                  </div>
                </div>
              </div>
            ),
          },
          {
            header: 'Email',
            render: (row) => row.email ?? '—',
          },
          {
            header: 'Role',
            render: (row) => (
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                {getRoleLabel(row)}
              </span>
            ),
          },
          {
            header: 'Status',
            render: (row) => {
              const status = getStatusLabel(row)
              const active = status.toLowerCase() === 'active'

              return (
                <span
                  className={[
                    'rounded-full px-3 py-1 text-xs font-semibold',
                    active
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-600',
                  ].join(' ')}
                >
                  {status}
                </span>
              )
            },
          },
        ]}
        rows={rows}
        emptyMessage="No users found."
      />
    </div>
  )
}