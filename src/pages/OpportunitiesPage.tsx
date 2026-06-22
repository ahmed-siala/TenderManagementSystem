import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { ErrorState } from '../components/ErrorState'
import { LoadingState } from '../components/LoadingState'
import { ModuleHeader } from '../components/ModuleHeader'
import {
  createOpportunity,
  getOpportunities,
  importOpportunity,
  type OpportunityDto,
} from '../api/opportunitiesService'

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function formatStatus(value?: string | number) {
  if (value === 0 || value === '0') return 'Open'
  if (value === 1 || value === '1') return 'Won'
  if (value === 2 || value === '2') return 'Lost'
  if (typeof value === 'string' && value.trim()) return value
  return '—'
}

function getClientInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getClientAvatarColor(name: string) {
  const colors = [
    'bg-blue-500',
    'bg-violet-500',
    'bg-emerald-500',
    'bg-pink-500',
    'bg-amber-500',
    'bg-cyan-500',
  ]
  return colors[name.length % colors.length]
}

export default function OpportunitiesPage() {
  const navigate = useNavigate()

  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<OpportunityDto[]>([])
  const [showForm, setShowForm] = useState(false)
  const [importing, setImporting] = useState(false)
const [selectedFile, setSelectedFile] = useState<File | null>(null)
const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [clientName, setClientName] = useState('')
  const [estimatedCost, setEstimatedCost] = useState<number>(0)
  const [expectedRevenue, setExpectedRevenue] = useState<number>(0)
  const [status, setStatus] = useState<number>(0)

  async function loadOpportunities() {
    setLoading(true)
    setError(null)

    try {
      const data = await getOpportunities()
      setRows(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load opportunities.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOpportunities()
  }, [])

  const openCount = useMemo(
    () => rows.filter((row) => String(row.status) === '0' || String(row.status).toLowerCase() === 'open').length,
    [rows],
  )


  const totalRevenue = useMemo(() => {
    return rows.reduce((sum, row) => sum + Number(row.expectedRevenue || 0), 0)
  }, [rows])

  const resetForm = (): void => {
  setTitle('')
  setDescription('')
  setClientName('')
  setEstimatedCost(0)
  setExpectedRevenue(0)
  setStatus(0)
}

  const handleAddOpportunity = () => {
    setShowForm(true)
  }
  const handleImportOpportunity = async () => {
  if (!selectedFile) {
    alert('Please select a file first')
    return
  }

  try {
    setImporting(true)

    console.log('Selected file:', selectedFile)

const data = await importOpportunity(selectedFile)

console.log('AI response:', data)

    setTitle(data.title || '')
    setDescription(data.description || '')
    setClientName(data.clientName || '')
    setEstimatedCost(Number(data.estimatedCost || 0))
    setExpectedRevenue(Number(data.expectedRevenue || 0))
    setStatus(Number(data.status || 0))

    setShowForm(true)
  } catch (err: any) {
    console.error(err)
    alert(err?.response?.data?.message || 'Failed to import opportunity')
  } finally {
  setImporting(false)
  setSelectedFile(null)

  if (fileInputRef.current) {
    fileInputRef.current.value = ''
  }
}
}

  const handleCancel = () => {
    resetForm()
    setShowForm(false)
  }

  const handleSaveOpportunity = async () => {
    try {
      setSaving(true)

      if (!title.trim()) {
        alert('Title is required')
        return
      }

      if (!clientName.trim()) {
        alert('Client name is required')
        return
      }

      await createOpportunity({
        title: title.trim(),
        description: description.trim() || undefined,
        clientName: clientName.trim(),
        estimatedCost: Number(estimatedCost) || 0,
        expectedRevenue: Number(expectedRevenue) || 0,
        status,
      })

      await loadOpportunities()
      resetForm()
      setShowForm(false)
      alert('Opportunity created successfully')
    } catch (err: any) {
      console.error(err)
      alert(err?.response?.data?.message || 'Failed to create opportunity')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateQuote = (row: OpportunityDto) => {
    navigate('/quotes', {
      state: {
        fromOpportunity: true,
        opportunity: {
          id: row.id,
          title: row.title,
          description: row.description,
          clientName: row.clientName,
        },
      },
    })
  }

  if (loading) return <LoadingState label="Loading opportunities..." />
  if (error) return <ErrorState message={error} />

  return (
    <div className="space-y-6">
      <ModuleHeader
  title="Opportunities"
  description="Track clients, sales leads, and opportunity movement in a cleaner CRM-style workspace."
  rightSlot={
    <div className="flex items-center gap-3">
      <label className="cursor-pointer rounded-2xl border border-[#dbe4f0] bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-[#f8fafc]">
        Choose File
        <input
  ref={fileInputRef}
  type="file"
  accept=".pdf,image/*"
  className="hidden"
  onChange={(e) => {
    const file = e.target.files?.[0]

    if (file) {
      setSelectedFile(file)
    }
  }}
/>
      </label>

      <button
        type="button"
        onClick={handleImportOpportunity}
        disabled={!selectedFile || importing}
        className="rounded-2xl bg-[#7c3aed] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#6d28d9] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {importing ? 'Importing...' : 'Import AI'}
      </button>

      <button
        type="button"
        onClick={handleAddOpportunity}
        className="rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
      >
        Add Opportunity
      </button>
    </div>
  }
/>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Opportunities</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{rows.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Open Deals</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{openCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Expected Revenue</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">
            {totalRevenue.toFixed(2)}
          </h3>
        </div>
      </section>

      {showForm && (
        <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900">Create Opportunity</h2>
            <p className="mt-1 text-sm text-slate-500">
              Add a new sales opportunity with client and financial details.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter title"
                className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Client Name
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Enter client name"
                className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Estimated Cost
              </label>
              <input
                type="number"
                min="0"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(Number(e.target.value) || 0)}
                className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Expected Revenue
              </label>
              <input
                type="number"
                min="0"
                value={expectedRevenue}
                onChange={(e) => setExpectedRevenue(Number(e.target.value) || 0)}
                className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
              >
                <option value={0}>Open</option>
                <option value={1}>Won</option>
                <option value={2}>Lost</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter description"
                className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={handleSaveOpportunity}
              disabled={saving}
              className="rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Opportunity'}
            </button>

            <button
              type="button"
              onClick={handleCancel}
              className="rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-[#eef4ff]"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.slice(0, 3).map((row, index) => {
          const client = row.clientName || 'Client'
          return (
            <div
              key={row.id ?? index}
              className="rounded-[26px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white ${getClientAvatarColor(
                    client,
                  )}`}
                >
                  {getClientInitials(client)}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-semibold text-slate-900">
                    {row.title ?? 'Untitled'}
                  </h3>
                  <p className="mt-1 truncate text-sm text-slate-500">{client}</p>
                </div>

                <span className="rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#2563eb]">
                  {formatStatus(row.status)}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#f8fafc] p-3">
                  <p className="text-xs text-slate-400">Estimated Cost</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {Number(row.estimatedCost || 0).toFixed(2)}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#f8fafc] p-3">
                  <p className="text-xs text-slate-400">Expected Revenue</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {Number(row.expectedRevenue || 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <DataTable<OpportunityDto>
        title="Opportunities Directory"
        columns={[
          {
            header: 'Client',
            render: (row) => {
              const client = row.clientName ?? 'Client'
              return (
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white ${getClientAvatarColor(
                      client,
                    )}`}
                  >
                    {getClientInitials(client)}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">{client}</div>
                    <div className="text-xs text-slate-500">
                      {row.title ?? '—'}
                    </div>
                  </div>
                </div>
              )
            },
          },
          {
            header: 'Status',
            render: (row) => (
              <span className="rounded-full bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#2563eb]">
                {formatStatus(row.status)}
              </span>
            ),
          },
          {
            header: 'Estimated Cost',
            render: (row) => Number(row.estimatedCost || 0).toFixed(2),
          },
          {
            header: 'Expected Revenue',
            render: (row) => Number(row.expectedRevenue || 0).toFixed(2),
          },
          {
            header: 'Created',
            render: (row) => formatDate(row.createdAt),
            className: 'whitespace-nowrap',
          },
          {
            header: 'Actions',
            render: (row) => (
              <button
                type="button"
                onClick={() => handleCreateQuote(row)}
                className="rounded-xl bg-[#10b981] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#059669]"
              >
                Create Quote
              </button>
            ),
            className: 'whitespace-nowrap',
          },
        ]}
        rows={rows}
        emptyMessage="No opportunities found."
      />
    </div>
  ) 
} 