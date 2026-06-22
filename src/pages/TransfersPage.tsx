import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { ModuleHeader } from '../components/ModuleHeader'

type TransferStatus = 'Draft' | 'Submitted' | 'Delivered'

type TransferDetail = {
  id: string
  description: string
  quantity: number
  unit: string
  sourceLocation: string
  destinationProject: string
}

type TransferRow = {
  id: string
  transferNumber: string
  stockEntryReference: string
  projectReference: string
  transferDate: string
  status: TransferStatus
  totalItems: number
}

type StockEntryNavigationState = {
  fromStockEntry?: boolean
  stock?: {
    entryNumber?: string
    purchaseOrderReference?: string
    supplierName?: string
    warehouseName?: string
    receivedBy?: string
    receivedDate?: string
    notes?: string
    totalAmount?: number
    items?: Array<{
      description?: string
      quantity?: number
      unit?: string
      sourceLocation?: string
      destinationProject?: string
    }>
  }
}

function createRow(
  overrides?: Partial<Omit<TransferDetail, 'id'>>,
): TransferDetail {
  return {
    id: crypto.randomUUID(),
    description: overrides?.description ?? '',
    quantity: Number(overrides?.quantity ?? 1) || 0,
    unit: overrides?.unit ?? '',
    sourceLocation: overrides?.sourceLocation ?? '',
    destinationProject: overrides?.destinationProject ?? '',
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function generateTransferNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `TR-${year}${month}${day}-${random}`
}

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function getStatusClass(status: TransferStatus) {
  if (status === 'Submitted') return 'bg-blue-100 text-blue-700'
  if (status === 'Delivered') return 'bg-emerald-100 text-emerald-700'
  return 'bg-slate-100 text-slate-700'
}

export default function TransfersPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const navState = (location.state as StockEntryNavigationState) || {}

  const [transferNumber, setTransferNumber] = useState(generateTransferNumber())
  const [stockEntryReference, setStockEntryReference] = useState('')
  const [projectReference, setProjectReference] = useState('')
  const [transferredBy, setTransferredBy] = useState('')
  const [transferDate, setTransferDate] = useState(getTodayDate())
  const [status, setStatus] = useState<TransferStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [details, setDetails] = useState<TransferDetail[]>([createRow()])

  const [transfers, setTransfers] = useState<TransferRow[]>([])

  useEffect(() => {
    if (navState?.fromStockEntry && navState?.stock) {
      const stock = navState.stock

      setStockEntryReference(stock.entryNumber || '')
      setProjectReference(stock.purchaseOrderReference || '')
      setTransferredBy(stock.receivedBy || '')

      setNotes(
        [
          `Created from Stock Entry ${stock.entryNumber || ''}`,
          stock.supplierName || '',
          stock.notes || '',
        ]
          .filter(Boolean)
          .join(' | '),
      )

      if (stock.items && stock.items.length > 0) {
        setDetails(
          stock.items.map((item) =>
            createRow({
              description: item.description || '',
              quantity: Number(item.quantity) || 1,
              unit: item.unit || 'pcs',
              sourceLocation: stock.warehouseName || 'Main Warehouse',
              destinationProject: stock.purchaseOrderReference || '',
            }),
          ),
        )
      }

      setStatus('Draft')
    }
  }, [navState])

  const totalItems = useMemo(() => {
    return details.reduce((sum, row) => sum + row.quantity, 0)
  }, [details])

  const submittedCount = useMemo(() => {
    return transfers.filter((t) => t.status === 'Submitted').length
  }, [transfers])

  const deliveredCount = useMemo(() => {
    return transfers.filter((t) => t.status === 'Delivered').length
  }, [transfers])

  const updateDetail = (
    id: string,
    field: keyof Omit<TransferDetail, 'id'>,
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

  const getValidItems = () => {
    return details.filter(
      (row) =>
        row.description.trim() &&
        row.quantity > 0 &&
        row.sourceLocation.trim() &&
        row.destinationProject.trim(),
    )
  }

  const handleReset = () => {
    setTransferNumber(generateTransferNumber())
    setStockEntryReference('')
    setProjectReference('')
    setTransferredBy('')
    setTransferDate(getTodayDate())
    setStatus('Draft')
    setNotes('')
    setDetails([createRow()])
  }

  const handleSaveDraft = () => {
    const payload = {
      header: {
        transferNumber,
        stockEntryReference,
        projectReference,
        transferredBy,
        transferDate,
        status,
        notes,
      },
      details,
      totalItems,
    }

    console.log('Transfer draft payload:', payload)
    alert('Transfer draft is ready.')
  }

  const handleSubmitTransfer = () => {
    if (!stockEntryReference.trim()) {
      alert('Stock entry reference is required')
      return
    }

    if (!projectReference.trim()) {
      alert('Project reference is required')
      return
    }

    const validItems = getValidItems()

    if (validItems.length === 0) {
      alert('Add at least one valid transfer line')
      return
    }

    const payload = {
      header: {
        transferNumber,
        stockEntryReference,
        projectReference,
        transferredBy,
        transferDate,
        status: 'Submitted' as TransferStatus,
        notes,
      },
      details: validItems,
      totalItems,
    }

    console.log('Submitted transfer payload:', payload)

    const alreadyExists = transfers.some((t) => t.transferNumber === transferNumber)

    if (!alreadyExists) {
      const newTransfer: TransferRow = {
        id: crypto.randomUUID(),
        transferNumber,
        stockEntryReference,
        projectReference,
        transferDate,
        status: 'Submitted',
        totalItems,
      }

      setTransfers((prev) => [newTransfer, ...prev])
    }

    setStatus('Submitted')
    alert('Transfer submitted successfully')
  }

  const handleSendToProcurementValidation = () => {
    if (!stockEntryReference.trim()) {
      alert('Stock entry reference is required')
      return
    }

    if (!projectReference.trim()) {
      alert('Project reference is required')
      return
    }

    const validItems = getValidItems()

    if (validItems.length === 0) {
      alert('Add at least one valid transfer line')
      return
    }

    navigate('/procurement-validations', {
      state: {
        fromTransfer: true,
        transfer: {
          transferNumber,
          stockEntryReference,
          projectReference,
          transferredBy,
          transferDate,
          notes,
          items: validItems,
        },
      },
    })
  }

  const handleMarkDelivered = (id: string) => {
    setTransfers((prev) =>
      prev.map((transfer) =>
        transfer.id === id
          ? {
              ...transfer,
              status: 'Delivered',
            }
          : transfer,
      ),
    )

    alert('Transfer marked as delivered')
  }

  const handleDeleteTransfer = (id: string) => {
    setTransfers((prev) => prev.filter((transfer) => transfer.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Transfers"
          description="Move stock from warehouse to project destination points."
          actionLabel="Save Draft"
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSubmitTransfer}
            className="rounded-2xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            Submit Transfer
          </button>

          <button
            type="button"
            onClick={handleSendToProcurementValidation}
            className="rounded-2xl bg-[#10b981] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#059669]"
          >
            Send to Procurement Validation
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Transfers</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{transfers.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Submitted</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{submittedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Delivered</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{deliveredCount}</h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#e5e7fb] bg-gradient-to-br from-white to-[#f8f9ff] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Transfer Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Logistics information for stock movement to projects.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-[#e1e5fb] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#f4f6ff]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Transfer Number
            </label>
            <input
              type="text"
              value={transferNumber}
              onChange={(e) => setTransferNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#e1e5fb] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Stock Entry Reference
            </label>
            <input
              type="text"
              value={stockEntryReference}
              onChange={(e) => setStockEntryReference(e.target.value)}
              placeholder="SE-2026..."
              className="w-full rounded-2xl border border-[#e1e5fb] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Project Reference
            </label>
            <input
              type="text"
              value={projectReference}
              onChange={(e) => setProjectReference(e.target.value)}
              placeholder="Project reference"
              className="w-full rounded-2xl border border-[#e1e5fb] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Transferred By
            </label>
            <input
              type="text"
              value={transferredBy}
              onChange={(e) => setTransferredBy(e.target.value)}
              placeholder="Employee name"
              className="w-full rounded-2xl border border-[#e1e5fb] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Transfer Date
            </label>
            <input
              type="date"
              value={transferDate}
              onChange={(e) => setTransferDate(e.target.value)}
              className="w-full rounded-2xl border border-[#e1e5fb] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TransferStatus)}
              className="w-full rounded-2xl border border-[#e1e5fb] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Submitted">Submitted</option>
              <option value="Delivered">Delivered</option>
            </select>
          </div>

          <div className="md:col-span-2 xl:col-span-3">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write notes for this transfer..."
              className="w-full rounded-2xl border border-[#e1e5fb] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#e5e7fb] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Transfer Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Define where stock is coming from and where it is going.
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
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2">Source Location</th>
                <th className="px-3 py-2">Destination Project</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>

            <tbody>
              {details.map((row) => (
                <tr key={row.id} className="rounded-2xl bg-[#f8f9ff]">
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) =>
                        updateDetail(row.id, 'description', e.target.value)
                      }
                      placeholder="Item description"
                      className="w-full min-w-[220px] rounded-xl border border-[#e1e5fb] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      value={row.quantity}
                      onChange={(e) =>
                        updateDetail(row.id, 'quantity', Number(e.target.value) || 0)
                      }
                      className="w-24 rounded-xl border border-[#e1e5fb] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.unit}
                      onChange={(e) =>
                        updateDetail(row.id, 'unit', e.target.value)
                      }
                      placeholder="pcs / kg / box"
                      className="w-24 rounded-xl border border-[#e1e5fb] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.sourceLocation}
                      onChange={(e) =>
                        updateDetail(row.id, 'sourceLocation', e.target.value)
                      }
                      placeholder="Warehouse"
                      className="w-full min-w-[180px] rounded-xl border border-[#e1e5fb] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.destinationProject}
                      onChange={(e) =>
                        updateDetail(row.id, 'destinationProject', e.target.value)
                      }
                      placeholder="Project"
                      className="w-full min-w-[180px] rounded-xl border border-[#e1e5fb] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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

        <div className="mt-8 flex justify-end">
          <div className="w-full max-w-md rounded-[24px] border border-[#e1e5fb] bg-[#f4f6ff] p-5">
            <div className="flex items-center justify-between py-2 text-base font-semibold text-slate-900">
              <span>Total Items</span>
              <span className="text-xl">{totalItems}</span>
            </div>
          </div>
        </div>
      </section>

      <DataTable<TransferRow>
        title="Transfers Directory"
        columns={[
          {
            header: 'Transfer #',
            render: (row) => row.transferNumber,
            className: 'whitespace-nowrap',
          },
          {
            header: 'Stock Entry Ref',
            render: (row) => row.stockEntryReference,
          },
          {
            header: 'Project Ref',
            render: (row) => row.projectReference,
          },
          {
            header: 'Status',
            render: (row) => (
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(row.status)}`}>
                {row.status}
              </span>
            ),
          },
          {
            header: 'Transfer Date',
            render: (row) => formatDate(row.transferDate),
            className: 'whitespace-nowrap',
          },
          {
            header: 'Items',
            render: (row) => row.totalItems,
            className: 'whitespace-nowrap',
          },
          {
            header: 'Action',
            render: (row) => (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleMarkDelivered(row.id)}
                  disabled={row.status === 'Delivered'}
                  className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {row.status === 'Delivered' ? 'Delivered' : 'Mark Delivered'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteTransfer(row.id)}
                  className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-100"
                >
                  Remove
                </button>
              </div>
            ),
          },
        ]}
        rows={transfers}
        emptyMessage="No transfers found."
      />
    </div>
  )
}