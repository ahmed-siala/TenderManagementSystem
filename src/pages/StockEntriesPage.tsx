import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { ModuleHeader } from '../components/ModuleHeader'

type StockEntryStatus = 'Draft' | 'Received' | 'Stored' | 'Transferred'

type StockEntryDetail = {
  id: string
  description: string
  quantity: number
  unit: string
  unitCost: number
  total: number
}

type StockEntryRow = {
  id: string
  entryNumber: string
  purchaseOrderReference: string
  supplierName: string
  status: StockEntryStatus
  receivedDate: string
  totalAmount: number
}

type PurchaseOrderNavigationState = {
  fromPurchaseOrder?: boolean
  order?: {
    orderNumber?: string
    supplierName?: string
    purchaseRequestReference?: string
    buyerName?: string
    orderDate?: string
    expectedDate?: string
    notes?: string
    totalAmount?: number
    items?: Array<{
      id?: string
      description?: string
      quantity?: number
      unit?: string
      unitPrice?: number
      total?: number
    }>
  }
}

function createRow(
  overrides?: Partial<Omit<StockEntryDetail, 'id' | 'total'>>,
): StockEntryDetail {
  const quantity = Number(overrides?.quantity ?? 1) || 0
  const unitCost = Number(overrides?.unitCost ?? 0) || 0

  return {
    id: crypto.randomUUID(),
    description: overrides?.description ?? '',
    quantity,
    unit: overrides?.unit ?? '',
    unitCost,
    total: quantity * unitCost,
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function generateEntryNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `SE-${year}${month}${day}-${random}`
}

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function getStatusClass(status: StockEntryStatus) {
  if (status === 'Received') return 'bg-amber-100 text-amber-700'
  if (status === 'Stored') return 'bg-emerald-100 text-emerald-700'
  if (status === 'Transferred') return 'bg-blue-100 text-blue-700'
  return 'bg-slate-100 text-slate-700'
}

export default function StockEntriesPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const navState = (location.state as PurchaseOrderNavigationState) || {}

  const [entryNumber, setEntryNumber] = useState(generateEntryNumber())
  const [purchaseOrderReference, setPurchaseOrderReference] = useState('')
  const [supplierName, setSupplierName] = useState('')
  const [warehouseName, setWarehouseName] = useState('Main Warehouse')
  const [receivedBy, setReceivedBy] = useState('')
  const [receivedDate, setReceivedDate] = useState(getTodayDate())
  const [status, setStatus] = useState<StockEntryStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [details, setDetails] = useState<StockEntryDetail[]>([createRow()])

  const [entries, setEntries] = useState<StockEntryRow[]>([])

  useEffect(() => {
    if (navState?.fromPurchaseOrder && navState?.order) {
      const po = navState.order

      setPurchaseOrderReference(po.orderNumber || '')
      setSupplierName(po.supplierName || '')
      setReceivedBy(po.buyerName || '')
      setNotes(
        [
          `Created from Purchase Order ${po.orderNumber || ''}`,
          po.purchaseRequestReference
            ? `PR Ref: ${po.purchaseRequestReference}`
            : '',
          po.notes || '',
        ]
          .filter(Boolean)
          .join(' | '),
      )

      const mappedItems =
        po.items && po.items.length > 0
          ? po.items.map((item) =>
              createRow({
                description: item.description || '',
                quantity: Number(item.quantity) || 1,
                unit: item.unit || 'pcs',
                unitCost: Number(item.unitPrice) || 0,
              }),
            )
          : [createRow()]

      setDetails(mappedItems)
      setStatus('Received')
    }
  }, [navState])

  const totalAmount = useMemo(() => {
    return details.reduce((sum, row) => sum + row.total, 0)
  }, [details])

  const receivedCount = useMemo(() => {
    return entries.filter((e) => e.status === 'Received').length
  }, [entries])

  const storedCount = useMemo(() => {
    return entries.filter((e) => e.status === 'Stored').length
  }, [entries])

  const transferredCount = useMemo(() => {
    return entries.filter((e) => e.status === 'Transferred').length
  }, [entries])

  const updateDetail = (
    id: string,
    field: keyof Omit<StockEntryDetail, 'id' | 'total'>,
    value: string | number,
  ) => {
    setDetails((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row

        const updatedRow = {
          ...row,
          [field]: value,
        }

        const quantity = Number(updatedRow.quantity) || 0
        const unitCost = Number(updatedRow.unitCost) || 0

        return {
          ...updatedRow,
          total: quantity * unitCost,
        }
      }),
    )
  }

  const addRow = () => {
    setDetails((prev) => [...prev, createRow()])
  }

  const removeRow = (id: string) => {
    setDetails((prev) => {
      if (prev.length === 1) {
        return [createRow()]
      }

      return prev.filter((row) => row.id !== id)
    })
  }

  const handleReset = () => {
    setEntryNumber(generateEntryNumber())
    setPurchaseOrderReference('')
    setSupplierName('')
    setWarehouseName('Main Warehouse')
    setReceivedBy('')
    setReceivedDate(getTodayDate())
    setStatus('Draft')
    setNotes('')
    setDetails([createRow()])
  }

  const handleSaveDraft = () => {
    const payload = {
      header: {
        entryNumber,
        purchaseOrderReference,
        supplierName,
        warehouseName,
        receivedBy,
        receivedDate,
        status,
        notes,
      },
      details,
      totalAmount,
    }

    console.log('Stock entry draft payload:', payload)
    alert('Stock entry draft is ready.')
  }

  const handleSubmitEntry = () => {
    if (!purchaseOrderReference.trim()) {
      alert('Purchase order reference is required')
      return
    }

    if (!supplierName.trim()) {
      alert('Supplier name is required')
      return
    }

    const hasValidDetail = details.some(
      (row) => row.description.trim() && row.quantity > 0,
    )

    if (!hasValidDetail) {
      alert('Add at least one valid stock line')
      return
    }

    const payload = {
      header: {
        entryNumber,
        purchaseOrderReference,
        supplierName,
        warehouseName,
        receivedBy,
        receivedDate,
        status: 'Stored' as StockEntryStatus,
        notes,
      },
      details,
      totalAmount,
    }

    console.log('Submitted stock entry payload:', payload)

    const newEntry: StockEntryRow = {
      id: crypto.randomUUID(),
      entryNumber,
      purchaseOrderReference,
      supplierName,
      status: 'Stored',
      receivedDate,
      totalAmount,
    }

    setEntries((prev) => [newEntry, ...prev])
    setStatus('Stored')
    alert('Stock entry submitted successfully')
  }

  const handleTransferToProject = () => {
    const validItems = details.filter(
      (row) => row.description.trim() && row.quantity > 0,
    )

    if (validItems.length === 0) {
      alert('Add at least one valid item before transfer')
      return
    }

    navigate('/transfers', {
      state: {
        fromStockEntry: true,
        stock: {
          entryNumber,
          purchaseOrderReference,
          supplierName,
          warehouseName,
          receivedBy,
          receivedDate,
          notes,
          totalAmount,
          items: validItems,
        },
      },
    })
  }

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((entry) => entry.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Stock Entries"
          description="Receive materials into warehouse stock before project transfer."
          actionLabel="Save Draft"
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSubmitEntry}
            className="rounded-2xl bg-[#10b981] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#059669]"
          >
            Submit Entry
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Entries</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{entries.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Received</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{receivedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Stored</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{storedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Transferred</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{transferredCount}</h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#dfe8da] bg-gradient-to-br from-white to-[#f7fcf8] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Stock Entry Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Warehouse reception information and stock control details.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-[#d7e9db] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#f3fbf5]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Entry Number</label>
            <input
              type="text"
              value={entryNumber}
              onChange={(e) => setEntryNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Purchase Order Reference
            </label>
            <input
              type="text"
              value={purchaseOrderReference}
              onChange={(e) => setPurchaseOrderReference(e.target.value)}
              placeholder="PO-2026..."
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Supplier Name</label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="Supplier name"
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Warehouse</label>
            <input
              type="text"
              value={warehouseName}
              onChange={(e) => setWarehouseName(e.target.value)}
              placeholder="Warehouse"
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Received By</label>
            <input
              type="text"
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
              placeholder="Receiver name"
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Received Date</label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StockEntryStatus)}
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Received">Received</option>
              <option value="Stored">Stored</option>
              <option value="Transferred">Transferred</option>
            </select>
          </div>

          <div className="md:col-span-2 xl:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write notes for this stock entry..."
              className="w-full rounded-2xl border border-[#d7e9db] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#dfe8da] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Stock Entry Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Register received stock lines from the purchase order.
            </p>
          </div>

          <button
            type="button"
            onClick={addRow}
            className="rounded-2xl bg-[#10b981] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#059669]"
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
                <th className="px-3 py-2">Unit Cost</th>
                <th className="px-3 py-2">Line Total</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>

            <tbody>
              {details.map((row) => (
                <tr key={row.id} className="rounded-2xl bg-[#f7fcf8]">
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) =>
                        updateDetail(row.id, 'description', e.target.value)
                      }
                      placeholder="Item description"
                      className="w-full min-w-[260px] rounded-xl border border-[#d7e9db] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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
                      className="w-24 rounded-xl border border-[#d7e9db] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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
                      className="w-24 rounded-xl border border-[#d7e9db] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.unitCost}
                      onChange={(e) =>
                        updateDetail(
                          row.id,
                          'unitCost',
                          Number(e.target.value) || 0,
                        )
                      }
                      className="w-32 rounded-xl border border-[#d7e9db] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3 text-sm font-semibold text-slate-900">
                    {row.total.toFixed(2)}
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
          <div className="w-full max-w-md rounded-[24px] border border-[#d7e9db] bg-[#f3fbf5] p-5">
            <div className="flex items-center justify-between py-2 text-base font-semibold text-slate-900">
              <span>Total Amount</span>
              <span className="text-xl">{totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleTransferToProject}
          className="rounded-2xl bg-[#2563eb] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
        >
          Transfer to Project
        </button>
      </div>

      <DataTable<StockEntryRow>
        title="Stock Entries Directory"
        columns={[
          {
            header: 'Entry #',
            render: (row) => row.entryNumber,
            className: 'whitespace-nowrap',
          },
          {
            header: 'PO Ref',
            render: (row) => row.purchaseOrderReference,
          },
          {
            header: 'Supplier',
            render: (row) => row.supplierName,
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
            header: 'Received Date',
            render: (row) => formatDate(row.receivedDate),
            className: 'whitespace-nowrap',
          },
          {
            header: 'Total',
            render: (row) => row.totalAmount.toFixed(2),
            className: 'whitespace-nowrap',
          },
          {
            header: 'Action',
            render: (row) => (
              <button
                type="button"
                onClick={() => handleDeleteEntry(row.id)}
                className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
              >
                Remove
              </button>
            ),
          },
        ]}
        rows={entries}
        emptyMessage="No stock entries found."
      />
    </div>
  )
}