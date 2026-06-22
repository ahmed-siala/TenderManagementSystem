import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { ModuleHeader } from '../components/ModuleHeader'

type PurchaseOrderStatus = 'Draft' | 'Submitted' | 'Approved' | 'Ordered'

type PurchaseOrderDetail = {
  id: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  total: number
}

type PurchaseOrderRow = {
  id: string
  orderNumber: string
  supplierName: string
  purchaseRequestReference: string
  buyerName: string
  orderDate: string
  expectedDate: string
  notes: string
  status: PurchaseOrderStatus
  totalAmount: number
  items: PurchaseOrderDetail[]
}

type ProcurementRequestNavigationState = {
  fromPurchaseRequest?: boolean
  request?: {
    id: number | string
    projectName?: string
    materialName?: string
    quantity?: number
    unit?: string
    estimatedPrice?: number
    supplierName?: string
    status?: number | string
  }
}

function createRow(
  overrides?: Partial<Omit<PurchaseOrderDetail, 'id' | 'total'>>,
): PurchaseOrderDetail {
  const quantity = Number(overrides?.quantity ?? 1) || 0
  const unitPrice = Number(overrides?.unitPrice ?? 0) || 0

  return {
    id: crypto.randomUUID(),
    description: overrides?.description ?? '',
    quantity,
    unit: overrides?.unit ?? '',
    unitPrice,
    total: quantity * unitPrice,
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function getExpectedDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 10)
  return date.toISOString().split('T')[0]
}

function generateOrderNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `PO-${year}${month}${day}-${random}`
}

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function getStatusClass(status: PurchaseOrderStatus) {
  if (status === 'Submitted') return 'bg-blue-100 text-blue-700'
  if (status === 'Approved') return 'bg-emerald-100 text-emerald-700'
  if (status === 'Ordered') return 'bg-violet-100 text-violet-700'
  return 'bg-slate-100 text-slate-700'
}

export default function PurchaseOrdersPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const navState = (location.state as ProcurementRequestNavigationState) || {}

  const [orderNumber, setOrderNumber] = useState(generateOrderNumber())
  const [supplierName, setSupplierName] = useState('')
  const [purchaseRequestReference, setPurchaseRequestReference] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [orderDate, setOrderDate] = useState(getTodayDate())
  const [expectedDate, setExpectedDate] = useState(getExpectedDate())
  const [status, setStatus] = useState<PurchaseOrderStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [details, setDetails] = useState<PurchaseOrderDetail[]>([createRow()])

  const [orders, setOrders] = useState<PurchaseOrderRow[]>([])

  useEffect(() => {
    if (navState?.fromPurchaseRequest && navState?.request) {
      const req = navState.request

      setPurchaseRequestReference(`PR-${req.id}`)
      setSupplierName(req.supplierName || '')
      setBuyerName('Procurement Officer')
      setNotes(
        [
          `Created from Procurement Request #${req.id}`,
          req.projectName || '',
          req.materialName || '',
        ]
          .filter(Boolean)
          .join(' | '),
      )

      setDetails([
        createRow({
          description: req.materialName || '',
          quantity: Number(req.quantity) || 1,
          unit: req.unit || 'pcs',
          unitPrice: Number(req.estimatedPrice) || 0,
        }),
      ])
    }
  }, [navState])

  const totalAmount = useMemo(() => {
    return details.reduce((sum, row) => sum + row.total, 0)
  }, [details])

  const submittedCount = useMemo(() => {
    return orders.filter((o) => o.status === 'Submitted').length
  }, [orders])

  const approvedCount = useMemo(() => {
    return orders.filter((o) => o.status === 'Approved').length
  }, [orders])

  const orderedCount = useMemo(() => {
    return orders.filter((o) => o.status === 'Ordered').length
  }, [orders])

  const updateDetail = (
    id: string,
    field: keyof Omit<PurchaseOrderDetail, 'id' | 'total'>,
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
        const unitPrice = Number(updatedRow.unitPrice) || 0

        return {
          ...updatedRow,
          total: quantity * unitPrice,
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
    setOrderNumber(generateOrderNumber())
    setSupplierName('')
    setPurchaseRequestReference('')
    setBuyerName('')
    setOrderDate(getTodayDate())
    setExpectedDate(getExpectedDate())
    setStatus('Draft')
    setNotes('')
    setDetails([createRow()])
  }

  const handleSaveDraft = () => {
    const payload = {
      header: {
        orderNumber,
        supplierName,
        purchaseRequestReference,
        buyerName,
        orderDate,
        expectedDate,
        status,
        notes,
      },
      details,
      totalAmount,
    }

    console.log('Purchase order draft payload:', payload)
    alert('Purchase order draft is ready.')
  }

  const handleSubmitOrder = () => {
    if (!supplierName.trim()) {
      alert('Supplier name is required')
      return
    }

    if (!purchaseRequestReference.trim()) {
      alert('Purchase request reference is required')
      return
    }

    const validItems = details.filter(
      (row) => row.description.trim() && row.quantity > 0,
    )

    if (validItems.length === 0) {
      alert('Add at least one valid order line')
      return
    }

    const payload = {
      header: {
        orderNumber,
        supplierName,
        purchaseRequestReference,
        buyerName,
        orderDate,
        expectedDate,
        status: 'Submitted' as PurchaseOrderStatus,
        notes,
      },
      details: validItems,
      totalAmount,
    }

    console.log('Submitted purchase order payload:', payload)

    const newOrder: PurchaseOrderRow = {
      id: crypto.randomUUID(),
      orderNumber,
      supplierName,
      purchaseRequestReference,
      buyerName,
      orderDate,
      expectedDate,
      notes,
      status: 'Submitted',
      totalAmount,
      items: validItems.map((item) => ({
        ...item,
        id: crypto.randomUUID(),
      })),
    }

    setOrders((prev) => [newOrder, ...prev])
    setStatus('Submitted')
    alert('Purchase order submitted successfully')
    handleReset()
  }

  const handleDeleteOrder = (id: string) => {
    setOrders((prev) => prev.filter((order) => order.id !== id))
  }

  const handleSendAsStockEntry = (row: PurchaseOrderRow) => {
    navigate('/stock-entries', {
      state: {
        fromPurchaseOrder: true,
        order: {
          orderNumber: row.orderNumber,
          supplierName: row.supplierName,
          purchaseRequestReference: row.purchaseRequestReference,
          buyerName: row.buyerName,
          orderDate: row.orderDate,
          expectedDate: row.expectedDate,
          notes: row.notes,
          totalAmount: row.totalAmount,
          items: row.items,
        },
      },
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Purchase Orders"
          description="Build supplier orders from approved procurement requests."
          actionLabel="Save Draft"
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSubmitOrder}
            className="rounded-2xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
          >
            Submit Order
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Orders</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{orders.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Submitted</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{submittedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Approved</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{approvedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Ordered</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{orderedCount}</h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Order Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Supplier and order schedule information.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#eef4ff]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Order Number</label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Supplier Name</label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="Supplier name"
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Purchase Request Reference
            </label>
            <input
              type="text"
              value={purchaseRequestReference}
              onChange={(e) => setPurchaseRequestReference(e.target.value)}
              placeholder="PR-2026..."
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Buyer Name</label>
            <input
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Procurement officer"
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Order Date</label>
            <input
              type="date"
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Expected Date</label>
            <input
              type="date"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PurchaseOrderStatus)}
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
              <option value="Ordered">Ordered</option>
            </select>
          </div>

          <div className="md:col-span-2 xl:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write notes for this purchase order..."
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Order Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Supplier order lines with quantity, price, and totals.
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
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2">Unit Price</th>
                <th className="px-3 py-2">Line Total</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>

            <tbody>
              {details.map((row) => (
                <tr key={row.id} className="rounded-2xl bg-[#f8fafc]">
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) =>
                        updateDetail(row.id, 'description', e.target.value)
                      }
                      placeholder="Item description"
                      className="w-full min-w-[260px] rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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
                      className="w-24 rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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
                      className="w-24 rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.unitPrice}
                      onChange={(e) =>
                        updateDetail(
                          row.id,
                          'unitPrice',
                          Number(e.target.value) || 0,
                        )
                      }
                      className="w-32 rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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
          <div className="w-full max-w-md rounded-[24px] border border-[#dbe4f0] bg-[#f8fafc] p-5">
            <div className="flex items-center justify-between py-2 text-base font-semibold text-slate-900">
              <span>Total Amount</span>
              <span className="text-xl">{totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>

      <DataTable<PurchaseOrderRow>
        title="Purchase Orders Directory"
        columns={[
          {
            header: 'Order #',
            render: (row) => row.orderNumber,
            className: 'whitespace-nowrap',
          },
          {
            header: 'Supplier',
            render: (row) => row.supplierName,
          },
          {
            header: 'Request Ref',
            render: (row) => row.purchaseRequestReference,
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
            header: 'Order Date',
            render: (row) => formatDate(row.orderDate),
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
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSendAsStockEntry(row)}
                  className="rounded-xl bg-[#2563eb] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#1d4ed8]"
                >
                  Send as Stock Entry
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteOrder(row.id)}
                  className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
                >
                  Remove
                </button>
              </div>
            ),
          },
        ]}
        rows={orders}
        emptyMessage="No purchase orders found."
      />
    </div>
  )
}