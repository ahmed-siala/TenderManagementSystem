import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../components/DataTable'
import { ModuleHeader } from '../components/ModuleHeader'

type InvoiceStatus = 'Draft' | 'Issued' | 'Paid'

type InvoiceDetail = {
  id: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  total: number
}

type InvoiceRow = {
  id: string
  invoiceNumber: string
  customerName: string
  projectReference: string
  executionReference: string
  invoiceDate: string
  status: InvoiceStatus
  totalAmount: number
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
    validatedQty: number
    consumedQty: number
    remark: string
  }>
  sentAt: string
  status: 'ReadyForInvoice'
}

const INVOICES_STORAGE_KEY = 'pfe.invoices.sent'

function createRow(
  overrides?: Partial<Omit<InvoiceDetail, 'id' | 'total'>>,
): InvoiceDetail {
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

function getDueDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 30)
  return date.toISOString().split('T')[0]
}

function generateInvoiceNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `INV-${year}${month}${day}-${random}`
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

function getStatusClass(status: InvoiceStatus) {
  if (status === 'Issued') return 'bg-blue-100 text-blue-700'
  if (status === 'Paid') return 'bg-emerald-100 text-emerald-700'
  return 'bg-slate-100 text-slate-700'
}

export default function InvoicesPage() {
  const [invoiceNumber, setInvoiceNumber] = useState(generateInvoiceNumber())
  const [customerName, setCustomerName] = useState('')
  const [projectReference, setProjectReference] = useState('')
  const [executionReference, setExecutionReference] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(getTodayDate())
  const [dueDate, setDueDate] = useState(getDueDate())
  const [status, setStatus] = useState<InvoiceStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [details, setDetails] = useState<InvoiceDetail[]>([createRow()])

  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [sentItems, setSentItems] = useState<SentInvoicePayload[]>([])

  useEffect(() => {
    const data = readSentInvoices()
    setSentItems(data)
  }, [])

  useEffect(() => {
    if (sentItems.length > 0) {
      const latest = sentItems[0]

      setProjectReference(latest.projectReference || '')
      setExecutionReference(latest.executionNumber || '')
      setNotes(
        [
          `Created from Execution ${latest.executionNumber || ''}`,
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
              quantity: Number(item.consumedQty || item.validatedQty) || 1,
              unit: 'service',
              unitPrice: 0,
            }),
          ),
        )
      }

      setStatus('Draft')
    }
  }, [sentItems])

  const totalAmount = useMemo(() => {
    return details.reduce((sum, row) => sum + row.total, 0)
  }, [details])

  const issuedCount = useMemo(() => {
    return invoices.filter((invoice) => invoice.status === 'Issued').length
  }, [invoices])

  const paidCount = useMemo(() => {
    return invoices.filter((invoice) => invoice.status === 'Paid').length
  }, [invoices])

  const readyForInvoiceCount = useMemo(() => {
    return sentItems.length
  }, [sentItems])

  const updateDetail = (
    id: string,
    field: keyof Omit<InvoiceDetail, 'id' | 'total'>,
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
    setInvoiceNumber(generateInvoiceNumber())
    setCustomerName('')
    setProjectReference('')
    setExecutionReference('')
    setInvoiceDate(getTodayDate())
    setDueDate(getDueDate())
    setStatus('Draft')
    setNotes('')
    setDetails([createRow()])
  }

  const handleSaveDraft = () => {
    const payload = {
      header: {
        invoiceNumber,
        customerName,
        projectReference,
        executionReference,
        invoiceDate,
        dueDate,
        status,
        notes,
      },
      details,
      totalAmount,
    }

    console.log('Invoice draft payload:', payload)
    alert('Invoice draft is ready.')
  }

  const handleIssueInvoice = () => {
    if (!customerName.trim()) {
      alert('Customer name is required')
      return
    }

    if (!projectReference.trim()) {
      alert('Project reference is required')
      return
    }

    const hasValidDetail = details.some(
      (row) => row.description.trim() && row.quantity > 0,
    )

    if (!hasValidDetail) {
      alert('Add at least one invoice line')
      return
    }

    const payload = {
      header: {
        invoiceNumber,
        customerName,
        projectReference,
        executionReference,
        invoiceDate,
        dueDate,
        status: 'Issued' as InvoiceStatus,
        notes,
      },
      details,
      totalAmount,
    }

    console.log('Issued invoice payload:', payload)

    const newInvoice: InvoiceRow = {
      id: crypto.randomUUID(),
      invoiceNumber,
      customerName,
      projectReference,
      executionReference,
      invoiceDate,
      status: 'Issued',
      totalAmount,
    }

    setInvoices((prev) => [newInvoice, ...prev])
    setStatus('Issued')
    alert('Invoice issued successfully')
    handleReset()
  }

  const handleDeleteInvoice = (id: string) => {
    setInvoices((prev) => prev.filter((invoice) => invoice.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Invoices"
          description="Prepare final client billing after execution is completed."
          actionLabel="Save Draft"
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleIssueInvoice}
            className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Issue Invoice
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Invoices</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{invoices.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Ready For Invoice</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{readyForInvoiceCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Issued</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{issuedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e8ebf3] bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Paid</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{paidCount}</h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#f3e6c9] bg-gradient-to-br from-white to-[#fffaf1] p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Invoice Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Invoice identity, customer information, and payment dates.
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-[#f0dfb8] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#fff6e5]"
          >
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Invoice Number</label>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Customer Name</label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name"
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Project Reference</label>
            <input
              type="text"
              value={projectReference}
              onChange={(e) => setProjectReference(e.target.value)}
              placeholder="PRJ-2026..."
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Execution Reference</label>
            <input
              type="text"
              value={executionReference}
              onChange={(e) => setExecutionReference(e.target.value)}
              placeholder="EX-2026..."
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Invoice Date</label>
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Issued">Issued</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          <div className="md:col-span-2 xl:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write invoice notes..."
              className="w-full rounded-2xl border border-[#f0dfb8] bg-white px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#f3e6c9] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Invoice Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Final billable lines with quantities, unit prices, and totals.
            </p>
          </div>

          <button
            type="button"
            onClick={addRow}
            className="rounded-2xl bg-[#f59e0b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#d97706]"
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
                <tr key={row.id} className="rounded-2xl bg-[#fffaf1]">
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) =>
                        updateDetail(row.id, 'description', e.target.value)
                      }
                      placeholder="Item description"
                      className="w-full min-w-[240px] rounded-xl border border-[#f0dfb8] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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
                      className="w-24 rounded-xl border border-[#f0dfb8] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.unit}
                      onChange={(e) => updateDetail(row.id, 'unit', e.target.value)}
                      placeholder="pcs / kg / service"
                      className="w-24 rounded-xl border border-[#f0dfb8] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.unitPrice}
                      onChange={(e) =>
                        updateDetail(row.id, 'unitPrice', Number(e.target.value) || 0)
                      }
                      className="w-32 rounded-xl border border-[#f0dfb8] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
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
          <div className="w-full max-w-md rounded-[24px] border border-[#f0dfb8] bg-[#fff6e5] p-5">
            <div className="flex items-center justify-between py-2 text-base font-semibold text-slate-900">
              <span>Total Amount</span>
              <span className="text-xl">{totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>

      <DataTable<InvoiceRow>
        title="Invoices Directory"
        columns={[
          {
            header: 'Invoice #',
            render: (row) => row.invoiceNumber,
            className: 'whitespace-nowrap',
          },
          {
            header: 'Customer',
            render: (row) => row.customerName,
          },
          {
            header: 'Project Ref',
            render: (row) => row.projectReference,
          },
          {
            header: 'Execution Ref',
            render: (row) => row.executionReference || '—',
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
            header: 'Total',
            render: (row) => row.totalAmount.toFixed(2),
            className: 'whitespace-nowrap',
          },
          {
            header: 'Action',
            render: (row) => (
              <button
                type="button"
                onClick={() => handleDeleteInvoice(row.id)}
                className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
              >
                Remove
              </button>
            ),
          },
        ]}
        rows={invoices}
        emptyMessage="No invoices found."
      />
    </div>
  )
}