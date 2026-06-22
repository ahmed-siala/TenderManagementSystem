import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { ModuleHeader } from '../components/ModuleHeader'

type ValidationStatus = 'Draft' | 'Approved' | 'Rejected' | 'SentToProjectManager'

type ValidationDetail = {
  id: string
  description: string
  requestedQty: number
  receivedQty: number
  transferredQty: number
  remark: string
}

type ValidationRow = {
  id: string
  validationNumber: string
  projectReference: string
  purchaseOrderReference: string
  stockEntryReference: string
  transferReference: string
  validationDate: string
  status: ValidationStatus
}

type TransferNavigationState = {
  fromTransfer?: boolean
  transfer?: {
    transferNumber?: string
    stockEntryReference?: string
    projectReference?: string
    transferredBy?: string
    transferDate?: string
    notes?: string
    items?: Array<{
      description?: string
      quantity?: number
      unit?: string
      sourceLocation?: string
      destinationProject?: string
    }>
  }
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

const EXECUTIONS_STORAGE_KEY = 'pfe.executions.sent'

function createRow(
  overrides?: Partial<Omit<ValidationDetail, 'id'>>,
): ValidationDetail {
  return {
    id: crypto.randomUUID(),
    description: overrides?.description ?? '',
    requestedQty: Number(overrides?.requestedQty ?? 0),
    receivedQty: Number(overrides?.receivedQty ?? 0),
    transferredQty: Number(overrides?.transferredQty ?? 0),
    remark: overrides?.remark ?? '',
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function generateValidationNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `PV-${year}${month}${day}-${random}`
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

function writeSentExecutions(items: SentExecutionPayload[]) {
  localStorage.setItem(EXECUTIONS_STORAGE_KEY, JSON.stringify(items))
}

function getStatusClass(status: ValidationStatus) {
  if (status === 'Approved') return 'bg-emerald-100 text-emerald-700'
  if (status === 'Rejected') return 'bg-red-100 text-red-700'
  if (status === 'SentToProjectManager') return 'bg-blue-100 text-blue-700'
  return 'bg-slate-100 text-slate-700'
}

export default function ProcurementValidationsPage() {
  const location = useLocation()
  const navState = (location.state as TransferNavigationState) || {}

  const [validationNumber, setValidationNumber] = useState(generateValidationNumber())
  const [projectReference, setProjectReference] = useState('')
  const [purchaseOrderReference, setPurchaseOrderReference] = useState('')
  const [stockEntryReference, setStockEntryReference] = useState('')
  const [transferReference, setTransferReference] = useState('')
  const [validatedBy, setValidatedBy] = useState('')
  const [validationDate, setValidationDate] = useState(getTodayDate())
  const [status, setStatus] = useState<ValidationStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [details, setDetails] = useState<ValidationDetail[]>([createRow()])

  const [rows, setRows] = useState<ValidationRow[]>([])

  useEffect(() => {
    if (navState?.fromTransfer && navState?.transfer) {
      const transfer = navState.transfer

      setTransferReference(transfer.transferNumber || '')
      setStockEntryReference(transfer.stockEntryReference || '')
      setProjectReference(transfer.projectReference || '')
      setValidatedBy(transfer.transferredBy || '')
      setNotes(
        [
          `Created from Transfer ${transfer.transferNumber || ''}`,
          transfer.notes || '',
        ]
          .filter(Boolean)
          .join(' | '),
      )

      if (transfer.items && transfer.items.length > 0) {
        setDetails(
          transfer.items.map((item) =>
            createRow({
              description: item.description || '',
              requestedQty: Number(item.quantity) || 0,
              receivedQty: Number(item.quantity) || 0,
              transferredQty: Number(item.quantity) || 0,
              remark: '',
            }),
          ),
        )
      }
    }
  }, [navState])

  const approvedCount = useMemo(() => {
    return rows.filter((r) => r.status === 'Approved').length
  }, [rows])

  const rejectedCount = useMemo(() => {
    return rows.filter((r) => r.status === 'Rejected').length
  }, [rows])

  const sentCount = useMemo(() => {
    return rows.filter((r) => r.status === 'SentToProjectManager').length
  }, [rows])

  const updateDetail = (
    id: string,
    field: keyof Omit<ValidationDetail, 'id'>,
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
    setValidationNumber(generateValidationNumber())
    setProjectReference('')
    setPurchaseOrderReference('')
    setStockEntryReference('')
    setTransferReference('')
    setValidatedBy('')
    setValidationDate(getTodayDate())
    setStatus('Draft')
    setNotes('')
    setDetails([createRow()])
  }

  const handleSaveDraft = () => {
    const payload = {
      header: {
        validationNumber,
        projectReference,
        purchaseOrderReference,
        stockEntryReference,
        transferReference,
        validatedBy,
        validationDate,
        status,
        notes,
      },
      details,
    }

    console.log('Validation draft payload:', payload)
    alert('Validation draft is ready.')
  }

  const handleApproveValidation = () => {
    if (!projectReference.trim()) {
      alert('Project reference is required')
      return
    }

    const newRow: ValidationRow = {
      id: crypto.randomUUID(),
      validationNumber,
      projectReference,
      purchaseOrderReference,
      stockEntryReference,
      transferReference,
      validationDate,
      status: 'Approved',
    }

    setRows((prev) => [newRow, ...prev])
    setStatus('Approved')
    alert('Validation approved successfully')
  }

  const handleRejectValidation = () => {
    const newRow: ValidationRow = {
      id: crypto.randomUUID(),
      validationNumber,
      projectReference,
      purchaseOrderReference,
      stockEntryReference,
      transferReference,
      validationDate,
      status: 'Rejected',
    }

    setRows((prev) => [newRow, ...prev])
    setStatus('Rejected')
    alert('Validation rejected')
  }

  const handleSendToProjectManager = () => {
    const validItems = details.filter((d) => d.description.trim() && d.transferredQty > 0)

    if (validItems.length === 0) {
      alert('Add at least one valid line before sending')
      return
    }

    const payload: SentExecutionPayload = {
      id: crypto.randomUUID(),
      validationNumber,
      projectReference,
      purchaseOrderReference,
      stockEntryReference,
      transferReference,
      validatedBy,
      validationDate,
      notes,
      items: validItems.map((item) => ({
        description: item.description,
        requestedQty: item.requestedQty,
        receivedQty: item.receivedQty,
        transferredQty: item.transferredQty,
        remark: item.remark,
      })),
      sentAt: new Date().toISOString(),
      status: 'Ready',
    }

    const current = readSentExecutions()
    const exists = current.some(
      (item) => item.validationNumber === validationNumber,
    )

    if (!exists) {
      writeSentExecutions([payload, ...current])
    }

    const sentRow: ValidationRow = {
      id: crypto.randomUUID(),
      validationNumber,
      projectReference,
      purchaseOrderReference,
      stockEntryReference,
      transferReference,
      validationDate,
      status: 'SentToProjectManager',
    }

    setRows((prev) => [sentRow, ...prev])
    setStatus('SentToProjectManager')
    alert('Sent to Project Manager successfully')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Procurement Validations"
          description="Review transfer quantities and validate stock movement before execution."
          actionLabel="Save Draft"
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleApproveValidation}
            className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Approve Validation
          </button>

          <button
            type="button"
            onClick={handleRejectValidation}
            className="rounded-2xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Reject Validation
          </button>

          <button
            type="button"
            onClick={handleSendToProjectManager}
            className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Send to Project Manager
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Validations</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{rows.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Approved</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{approvedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Rejected</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{rejectedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Sent Forward</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{sentCount}</h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#eadff8] bg-gradient-to-br from-white to-[#faf7ff] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Validation Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Validation identifiers and review information.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-[#eadff8] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#f8f3ff]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Validation Number</label>
            <input
              type="text"
              value={validationNumber}
              onChange={(e) => setValidationNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Project Reference</label>
            <input
              type="text"
              value={projectReference}
              onChange={(e) => setProjectReference(e.target.value)}
              placeholder="PRJ-2026..."
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Purchase Order Ref</label>
            <input
              type="text"
              value={purchaseOrderReference}
              onChange={(e) => setPurchaseOrderReference(e.target.value)}
              placeholder="PO-2026..."
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Stock Entry Ref</label>
            <input
              type="text"
              value={stockEntryReference}
              onChange={(e) => setStockEntryReference(e.target.value)}
              placeholder="SE-2026..."
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Transfer Ref</label>
            <input
              type="text"
              value={transferReference}
              onChange={(e) => setTransferReference(e.target.value)}
              placeholder="TR-2026..."
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Validated By</label>
            <input
              type="text"
              value={validatedBy}
              onChange={(e) => setValidatedBy(e.target.value)}
              placeholder="Procurement manager"
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Validation Date</label>
            <input
              type="date"
              value={validationDate}
              onChange={(e) => setValidationDate(e.target.value)}
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ValidationStatus)}
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="SentToProjectManager">Sent To Project Manager</option>
            </select>
          </div>

          <div className="md:col-span-2 xl:col-span-1">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write validation notes..."
              className="w-full rounded-2xl border border-[#e3d9f4] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#eadff8] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Validation Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Compare requested, received, and transferred quantities.
            </p>
          </div>

          <button
            type="button"
            onClick={addRow}
            className="rounded-2xl bg-[#7c3aed] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#6d28d9]"
          >
            Add Row
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-y-3">
            <thead>
              <tr className="text-left text-sm text-slate-400">
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Requested Qty</th>
                <th className="px-3 py-2">Received Qty</th>
                <th className="px-3 py-2">Transferred Qty</th>
                <th className="px-3 py-2">Remark</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>

            <tbody>
              {details.map((row) => (
                <tr key={row.id} className="rounded-2xl bg-[#faf7ff]">
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) => updateDetail(row.id, 'description', e.target.value)}
                      placeholder="Item description"
                      className="w-full min-w-[220px] rounded-xl border border-[#e3d9f4] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      value={row.requestedQty}
                      onChange={(e) => updateDetail(row.id, 'requestedQty', Number(e.target.value) || 0)}
                      className="w-24 rounded-xl border border-[#e3d9f4] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      value={row.receivedQty}
                      onChange={(e) => updateDetail(row.id, 'receivedQty', Number(e.target.value) || 0)}
                      className="w-24 rounded-xl border border-[#e3d9f4] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      value={row.transferredQty}
                      onChange={(e) => updateDetail(row.id, 'transferredQty', Number(e.target.value) || 0)}
                      className="w-24 rounded-xl border border-[#e3d9f4] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.remark}
                      onChange={(e) => updateDetail(row.id, 'remark', e.target.value)}
                      placeholder="Approved / missing qty / damaged"
                      className="w-full min-w-[220px] rounded-xl border border-[#e3d9f4] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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

      <DataTable<ValidationRow>
        title="Procurement Validation Directory"
        columns={[
          { header: 'Validation #', render: (row) => row.validationNumber },
          { header: 'Project Ref', render: (row) => row.projectReference },
          { header: 'PO Ref', render: (row) => row.purchaseOrderReference || '—' },
          { header: 'Stock Ref', render: (row) => row.stockEntryReference || '—' },
          { header: 'Transfer Ref', render: (row) => row.transferReference || '—' },
          {
            header: 'Status',
            render: (row) => (
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(row.status)}`}>
                {row.status}
              </span>
            ),
          },
          { header: 'Validation Date', render: (row) => formatDate(row.validationDate) },
        ]}
        rows={rows}
        emptyMessage="No procurement validations found."
      />
    </div>
  )
}