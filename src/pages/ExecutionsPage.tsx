import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../components/DataTable'
import { ModuleHeader } from '../components/ModuleHeader'

type ExecutionStatus = 'Draft' | 'Ready' | 'InProgress' | 'Completed' | 'SentToSalesManager'

type ExecutionDetail = {
  id: string
  description: string
  validatedQty: number
  consumedQty: number
  remark: string
}

type ExecutionRow = {
  id: string
  executionNumber: string
  projectReference: string
  validationReference: string
  executionDate: string
  status: ExecutionStatus
  totalLines: number
}

type SentExecutionPayload = {
  id: string
  validationNumber: string
  projectReference: string
  purchaseOrderReference: string
  stockEntryReference: string
  transferReference: string
  validatedBy: string
  validationDate: string
  notes: string
  items: Array<{
    description: string
    requestedQty: number
    receivedQty: number
    transferredQty: number
    remark: string
  }>
  sentAt: string
  status: 'Ready'
}

type SentInvoicePayload = {
  id: string
  executionNumber: string
  projectReference: string
  validationReference: string
  executionManager: string
  executionDate: string
  notes: string
  items: Array<{
    description: string
    quantity: number
    unit: string
    unitPrice: number
    total: number
  }>
  sentAt: string
  status: 'ReadyForInvoice'
}

const EXECUTIONS_STORAGE_KEY = 'pfe.executions.sent'
const INVOICES_STORAGE_KEY = 'pfe.invoices.sent'

function createRow(
  overrides?: Partial<Omit<ExecutionDetail, 'id'>>,
): ExecutionDetail {
  return {
    id: crypto.randomUUID(),
    description: overrides?.description ?? '',
    validatedQty: Number(overrides?.validatedQty ?? 0),
    consumedQty: Number(overrides?.consumedQty ?? 0),
    remark: overrides?.remark ?? '',
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function generateExecutionNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `EX-${year}${month}${day}-${random}`
}

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function readSentExecutions(): SentExecutionPayload[] {
  try {
    const raw = localStorage.getItem(EXECUTIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readSentInvoices(): SentInvoicePayload[] {
  try {
    const raw = localStorage.getItem(INVOICES_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeSentInvoices(items: SentInvoicePayload[]) {
  localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(items))
}

function getStatusClass(status: ExecutionStatus) {
  if (status === 'Ready') return 'bg-amber-100 text-amber-700'
  if (status === 'InProgress') return 'bg-blue-100 text-blue-700'
  if (status === 'Completed') return 'bg-emerald-100 text-emerald-700'
  if (status === 'SentToSalesManager') return 'bg-violet-100 text-violet-700'
  return 'bg-slate-100 text-slate-700'
}

export default function ExecutionsPage() {
  const [executionNumber, setExecutionNumber] = useState(generateExecutionNumber())
  const [projectReference, setProjectReference] = useState('')
  const [validationReference, setValidationReference] = useState('')
  const [executionManager, setExecutionManager] = useState('')
  const [executionDate, setExecutionDate] = useState(getTodayDate())
  const [status, setStatus] = useState<ExecutionStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [details, setDetails] = useState<ExecutionDetail[]>([createRow()])

  const [rows, setRows] = useState<ExecutionRow[]>([])
  const [sentItems, setSentItems] = useState<SentExecutionPayload[]>([])

  useEffect(() => {
    const data = readSentExecutions()
    setSentItems(data)
  }, [])

  useEffect(() => {
    if (sentItems.length > 0) {
      const latest = sentItems[0]

      setProjectReference(latest.projectReference || '')
      setValidationReference(latest.validationNumber || '')
      setExecutionManager(latest.validatedBy || '')
      setNotes(
        [
          `Created from Procurement Validation ${latest.validationNumber || ''}`,
          latest.notes || '',
        ]
          .filter(Boolean)
          .join(' | '),
      )

      if (latest.items && latest.items.length > 0) {
        setDetails(
          latest.items.map((item) =>
            createRow({
              description: item.description || '',
              validatedQty: Number(item.transferredQty) || 0,
              consumedQty: 0,
              remark: item.remark || '',
            }),
          ),
        )
      }

      setStatus('Ready')
    }
  }, [sentItems])

  const totalLines = useMemo(() => details.length, [details])

  const readyCount = useMemo(() => sentItems.length, [sentItems])

  const inProgressCount = useMemo(
    () => rows.filter((r) => r.status === 'InProgress').length,
    [rows],
  )

  const completedCount = useMemo(
    () => rows.filter((r) => r.status === 'Completed').length,
    [rows],
  )

  const sentCount = useMemo(
    () => rows.filter((r) => r.status === 'SentToSalesManager').length,
    [rows],
  )

  const updateDetail = (
    id: string,
    field: keyof Omit<ExecutionDetail, 'id'>,
    value: string | number,
  ) => {
    setDetails((prev) =>
      prev.map((row) =>
        row.id === id
          ? {
              ...row,
              [field]: value,
            }
          : row,
      ),
    )
  }

  const addRow = () => {
    setDetails((prev) => [...prev, createRow()])
  }

  const removeRow = (id: string) => {
    setDetails((prev) => {
      if (prev.length === 1) return [createRow()]
      return prev.filter((row) => row.id !== id)
    })
  }

  const handleReset = () => {
    setExecutionNumber(generateExecutionNumber())
    setProjectReference('')
    setValidationReference('')
    setExecutionManager('')
    setExecutionDate(getTodayDate())
    setStatus('Draft')
    setNotes('')
    setDetails([createRow()])
  }

  const handleSaveDraft = () => {
    const payload = {
      header: {
        executionNumber,
        projectReference,
        validationReference,
        executionManager,
        executionDate,
        status,
        notes,
      },
      details,
    }

    console.log('Execution draft payload:', payload)
    alert('Execution draft is ready.')
  }

  const handleStartExecution = () => {
    const newRow: ExecutionRow = {
      id: crypto.randomUUID(),
      executionNumber,
      projectReference,
      validationReference,
      executionDate,
      status: 'InProgress',
      totalLines,
    }

    setRows((prev) => [newRow, ...prev])
    setStatus('InProgress')
    alert('Execution started successfully')
  }

  const handleCompleteExecution = () => {
    const newRow: ExecutionRow = {
      id: crypto.randomUUID(),
      executionNumber,
      projectReference,
      validationReference,
      executionDate,
      status: 'Completed',
      totalLines,
    }

    setRows((prev) => [newRow, ...prev])
    setStatus('Completed')
    alert('Execution completed successfully')
  }

  const handleSendToSalesManager = () => {
    const validItems = details.filter(
      (item) => item.description.trim() && item.validatedQty > 0,
    )

    if (validItems.length === 0) {
      alert('Add at least one valid execution line before sending')
      return
    }

    const payload: SentInvoicePayload = {
      id: crypto.randomUUID(),
      executionNumber,
      projectReference,
      validationReference,
      executionManager,
      executionDate,
      notes,
      items: validItems.map((item) => ({
        description: item.description,
        quantity: Number(item.validatedQty) || 0,
        unit: 'service',
        unitPrice: 0,
        total: 0,
      })),
      sentAt: new Date().toISOString(),
      status: 'ReadyForInvoice',
    }

    const current = readSentInvoices()
    const exists = current.some(
      (item) => item.executionNumber === executionNumber,
    )

    if (!exists) {
      writeSentInvoices([payload, ...current])
    }

    const newRow: ExecutionRow = {
      id: crypto.randomUUID(),
      executionNumber,
      projectReference,
      validationReference,
      executionDate,
      status: 'SentToSalesManager',
      totalLines,
    }

    setRows((prev) => [newRow, ...prev])
    setStatus('SentToSalesManager')
    alert('Sent to Sales Manager successfully')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Executions"
          description="Track project delivery, progress, and readiness for invoicing."
          actionLabel="Save Draft"
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleStartExecution}
            className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Start Execution
          </button>

          <button
            type="button"
            onClick={handleCompleteExecution}
            className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Complete Execution
          </button>

          <button
            type="button"
            onClick={handleSendToSalesManager}
            className="rounded-2xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            Send to Sales Manager
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-5">
        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Executions</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{rows.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Ready</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{readyCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">In Progress</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{inProgressCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Completed</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{completedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Sent to Sales</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{sentCount}</h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#dce8f7] bg-gradient-to-br from-white to-[#f5fbff] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Execution Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Delivery and execution tracking information.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-[#dce8f7] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#eff7ff]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Execution Number</label>
            <input
              type="text"
              value={executionNumber}
              onChange={(e) => setExecutionNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#d6e6fa] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Project Reference</label>
            <input
              type="text"
              value={projectReference}
              onChange={(e) => setProjectReference(e.target.value)}
              placeholder="Project reference"
              className="w-full rounded-2xl border border-[#d6e6fa] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Validation Reference</label>
            <input
              type="text"
              value={validationReference}
              onChange={(e) => setValidationReference(e.target.value)}
              placeholder="PV-2026..."
              className="w-full rounded-2xl border border-[#d6e6fa] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Execution Manager</label>
            <input
              type="text"
              value={executionManager}
              onChange={(e) => setExecutionManager(e.target.value)}
              placeholder="Project manager"
              className="w-full rounded-2xl border border-[#d6e6fa] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Execution Date</label>
            <input
              type="date"
              value={executionDate}
              onChange={(e) => setExecutionDate(e.target.value)}
              className="w-full rounded-2xl border border-[#d6e6fa] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ExecutionStatus)}
              className="w-full rounded-2xl border border-[#d6e6fa] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Ready">Ready</option>
              <option value="InProgress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="SentToSalesManager">Sent To Sales Manager</option>
            </select>
          </div>

          <div className="md:col-span-2 xl:col-span-3">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write execution notes..."
              className="w-full rounded-2xl border border-[#d6e6fa] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#dce8f7] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Execution Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Track validated and consumed quantities during work execution.
            </p>
          </div>

          <button
            type="button"
            onClick={addRow}
            className="rounded-2xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            Add Row
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-y-3">
            <thead>
              <tr className="text-left text-sm text-slate-400">
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Validated Qty</th>
                <th className="px-3 py-2">Consumed Qty</th>
                <th className="px-3 py-2">Remark</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>

            <tbody>
              {details.map((row) => (
                <tr key={row.id} className="rounded-2xl bg-[#f5fbff]">
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) => updateDetail(row.id, 'description', e.target.value)}
                      placeholder="Item description"
                      className="w-full min-w-[220px] rounded-xl border border-[#d6e6fa] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      value={row.validatedQty}
                      onChange={(e) => updateDetail(row.id, 'validatedQty', Number(e.target.value) || 0)}
                      className="w-24 rounded-xl border border-[#d6e6fa] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      value={row.consumedQty}
                      onChange={(e) => updateDetail(row.id, 'consumedQty', Number(e.target.value) || 0)}
                      className="w-24 rounded-xl border border-[#d6e6fa] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.remark}
                      onChange={(e) => updateDetail(row.id, 'remark', e.target.value)}
                      placeholder="Execution remark"
                      className="w-full min-w-[220px] rounded-xl border border-[#d6e6fa] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <DataTable<ExecutionRow>
        title="Executions Directory"
        columns={[
          { header: 'Execution #', render: (row) => row.executionNumber },
          { header: 'Project Ref', render: (row) => row.projectReference },
          { header: 'Validation Ref', render: (row) => row.validationReference },
          {
            header: 'Status',
            render: (row) => (
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(row.status)}`}>
                {row.status}
              </span>
            ),
          },
          { header: 'Execution Date', render: (row) => formatDate(row.executionDate) },
          { header: 'Lines', render: (row) => row.totalLines },
        ]}
        rows={rows}
        emptyMessage="No executions found."
      />
    </div>
  )
}