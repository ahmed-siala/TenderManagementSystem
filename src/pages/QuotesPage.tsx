import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ModuleHeader } from '../components/ModuleHeader'
import { quotesService } from '../api/quotesService'

type QuoteStatus =
  | 'Draft'
  | 'Validated'
  | 'Sent'
  | 'Accepted'
  | 'Rejected'
  | 'ConvertedToOrder'

type QuoteDetail = {
  id: string
  itemCode: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  total: number
}

type OpportunityNavigationState = {
  fromOpportunity?: boolean
  opportunity?: {
    id?: string | number
    title?: string
    description?: string
    clientName?: string
  }
}

function createRow(): QuoteDetail {
  return {
    id: crypto.randomUUID(),
    itemCode: '',
    description: '',
    quantity: 1,
    unit: '',
    unitPrice: 0,
    total: 0,
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function getValidUntilDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 15)
  return date.toISOString().split('T')[0]
}

function generateQuoteNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `Q-${year}${month}${day}-${random}`
}

function getErrorMessage(err: any, fallback: string) {
  const data = err?.response?.data

  if (typeof data === 'string' && data.trim()) return data
  if (data?.message) return data.message
  if (data?.title) return data.title

  if (data?.errors) {
    const firstKey = Object.keys(data.errors)[0]
    if (
      firstKey &&
      Array.isArray(data.errors[firstKey]) &&
      data.errors[firstKey].length > 0
    ) {
      return data.errors[firstKey][0]
    }
  }

  return fallback
}

function statusBadgeClass(status: QuoteStatus) {
  switch (status) {
    case 'Draft':
      return 'bg-slate-100 text-slate-700'
    case 'Validated':
      return 'bg-emerald-100 text-emerald-700'
    case 'Sent':
      return 'bg-blue-100 text-blue-700'
    case 'Accepted':
      return 'bg-violet-100 text-violet-700'
    case 'Rejected':
      return 'bg-red-100 text-red-700'
    case 'ConvertedToOrder':
      return 'bg-amber-100 text-amber-700'
    default:
      return 'bg-slate-100 text-slate-700'
  }
}

export default function QuotesPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const navState = (location.state as OpportunityNavigationState) || {}

  const [currentQuoteId, setCurrentQuoteId] = useState<number | null>(null)

  const [quoteNumber, setQuoteNumber] = useState(generateQuoteNumber())
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [quoteDate, setQuoteDate] = useState(getTodayDate())
  const [validUntil, setValidUntil] = useState(getValidUntilDate())
  const [leadSource, setLeadSource] = useState('')
  const [opportunityReference, setOpportunityReference] = useState('')
  const [status, setStatus] = useState<QuoteStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [taxRate, setTaxRate] = useState(19)
  const [rows, setRows] = useState<QuoteDetail[]>([createRow()])

  const [isSaving, setIsSaving] = useState(false)
  const [isValidating, setIsValidating] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isAccepting, setIsAccepting] = useState(false)
  const [isRejecting, setIsRejecting] = useState(false)
  const [isConverting, setIsConverting] = useState(false)

  useEffect(() => {
    if (navState?.fromOpportunity && navState?.opportunity) {
      const opportunity = navState.opportunity

      setCustomerName(opportunity.clientName ?? '')
      setOpportunityReference(
        opportunity.id ? `OPP-${opportunity.id}` : opportunity.title ?? '',
      )

      const noteParts = [
        opportunity.title ? `From opportunity: ${opportunity.title}` : '',
        opportunity.description ?? '',
      ].filter(Boolean)

      if (noteParts.length > 0) {
        setNotes(noteParts.join(' | '))
      }
    }
  }, [navState])

  const subtotal = useMemo(() => rows.reduce((sum, row) => sum + row.total, 0), [rows])
  const taxAmount = useMemo(() => subtotal * (taxRate / 100), [subtotal, taxRate])
  const total = useMemo(() => subtotal + taxAmount, [subtotal, taxAmount])

  const updateRow = (
    id: string,
    field: keyof Omit<QuoteDetail, 'id' | 'total'>,
    value: string | number,
  ) => {
    setRows((prev) =>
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
    setRows((prev) => [...prev, createRow()])
  }

  const removeRow = (id: string) => {
    setRows((prev) => {
      if (prev.length === 1) {
        return [createRow()]
      }
      return prev.filter((row) => row.id !== id)
    })
  }

  const buildPayload = () => {
    return {
      quoteNumber,
      customerName,
      customerEmail: customerEmail || undefined,
      quoteDate: new Date(quoteDate).toISOString(),
      validUntil: validUntil ? new Date(validUntil).toISOString() : undefined,
      leadSource: leadSource || undefined,
      opportunityReference: opportunityReference || undefined,
      notes: notes || undefined,
      taxRate,
      details: rows.map((row) => ({
        itemCode: row.itemCode || undefined,
        description: row.description,
        quantity: Number(row.quantity) || 0,
        unit: row.unit || undefined,
        unitPrice: Number(row.unitPrice) || 0,
      })),
    }
  }

  const handleSaveDraft = async () => {
    try {
      setIsSaving(true)

      if (!quoteNumber.trim()) {
        alert('Quote number is required')
        return
      }

      if (!customerName.trim()) {
        alert('Customer name is required')
        return
      }

      if (rows.length === 0) {
        alert('At least one quote line is required')
        return
      }

      if (rows.some((row) => !row.description.trim())) {
        alert('Each quote line must have a description')
        return
      }

      if (rows.some((row) => Number(row.quantity) <= 0)) {
        alert('Each quote line must have a quantity greater than 0')
        return
      }

      if (rows.some((row) => Number(row.unitPrice) < 0)) {
        alert('Unit price cannot be negative')
        return
      }

      const payload = buildPayload()
      const created = await quotesService.create(payload)

      setCurrentQuoteId(created.id)
      setStatus(created.status)
      setQuoteNumber(created.quoteNumber)

      alert('Quote saved successfully')
    } catch (err: any) {
      console.error('Save quote error:', err)
      alert(getErrorMessage(err, 'Failed to save quote'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleValidateQuote = async () => {
    try {
      if (!currentQuoteId) {
        alert('Save the quote first')
        return
      }

      setIsValidating(true)
      const updated = await quotesService.changeStatus(currentQuoteId, 'Validated')
      setStatus(updated.status)
      alert(`Quote status updated to ${updated.status}`)
    } catch (err: any) {
      console.error(err)
      alert(getErrorMessage(err, 'Failed to validate quote'))
    } finally {
      setIsValidating(false)
    }
  }

  const handleSendQuote = async () => {
    try {
      if (!currentQuoteId) {
        alert('Save the quote first')
        return
      }

      setIsSending(true)
      const updated = await quotesService.changeStatus(currentQuoteId, 'Sent')
      setStatus(updated.status)
      alert(`Quote status updated to ${updated.status}`)
    } catch (err: any) {
      console.error(err)
      alert(getErrorMessage(err, 'Failed to send quote'))
    } finally {
      setIsSending(false)
    }
  }

  const handleAcceptQuote = async () => {
    try {
      if (!currentQuoteId) {
        alert('Save the quote first')
        return
      }

      setIsAccepting(true)
      const updated = await quotesService.changeStatus(currentQuoteId, 'Accepted')
      setStatus(updated.status)
      alert(`Quote status updated to ${updated.status}`)
    } catch (err: any) {
      console.error(err)
      alert(getErrorMessage(err, 'Failed to accept quote'))
    } finally {
      setIsAccepting(false)
    }
  }

  const handleRejectQuote = async () => {
    try {
      if (!currentQuoteId) {
        alert('Save the quote first')
        return
      }

      setIsRejecting(true)
      const updated = await quotesService.changeStatus(currentQuoteId, 'Rejected')
      setStatus(updated.status)
      alert(`Quote status updated to ${updated.status}`)
    } catch (err: any) {
      console.error(err)
      alert(getErrorMessage(err, 'Failed to reject quote'))
    } finally {
      setIsRejecting(false)
    }
  }

  const handleConvertToOrder = async () => {
    try {
      if (!currentQuoteId) {
        alert('Save the quote first')
        return
      }

      setIsConverting(true)
      await quotesService.convertToOrder(currentQuoteId)
      setStatus('ConvertedToOrder')
      alert('Order created successfully')
      navigate('/orders')
    } catch (err: any) {
      console.error(err)
      alert(getErrorMessage(err, 'Failed to convert quote to order'))
    } finally {
      setIsConverting(false)
    }
  }

  const handleReset = () => {
    setCurrentQuoteId(null)
    setQuoteNumber(generateQuoteNumber())
    setCustomerName('')
    setCustomerEmail('')
    setQuoteDate(getTodayDate())
    setValidUntil(getValidUntilDate())
    setLeadSource('')
    setOpportunityReference('')
    setStatus('Draft')
    setNotes('')
    setTaxRate(19)
    setRows([createRow()])
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Quotes"
          description="Prepare quote headers and line items in a cleaner document-style workspace."
          actionLabel={isSaving ? 'Saving...' : 'Save Draft'}
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleValidateQuote}
            disabled={isValidating || !currentQuoteId || status !== 'Draft'}
            className="rounded-2xl bg-[#10b981] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#059669] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isValidating ? 'Validating...' : 'Validate'}
          </button>

          <button
            type="button"
            onClick={handleSendQuote}
            disabled={isSending || !currentQuoteId || status !== 'Validated'}
            className="rounded-2xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSending ? 'Sending...' : 'Send'}
          </button>

          <button
            type="button"
            onClick={handleAcceptQuote}
            disabled={isAccepting || !currentQuoteId || status !== 'Sent'}
            className="rounded-2xl bg-[#8b5cf6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#7c3aed] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAccepting ? 'Accepting...' : 'Accept'}
          </button>

          <button
            type="button"
            onClick={handleRejectQuote}
            disabled={
              isRejecting ||
              !currentQuoteId ||
              !['Draft', 'Validated', 'Sent'].includes(status)
            }
            className="rounded-2xl bg-[#ef4444] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#dc2626] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRejecting ? 'Rejecting...' : 'Reject'}
          </button>

          <button
            type="button"
            onClick={handleConvertToOrder}
            disabled={isConverting || !currentQuoteId || status !== 'Accepted'}
            className="rounded-2xl bg-[#f59e0b] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#d97706] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isConverting ? 'Converting...' : 'Convert to Order'}
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Quote Status</p>
          <div className="mt-3">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass(status)}`}>
              {status}
            </span>
          </div>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Subtotal</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">
            {subtotal.toFixed(2)}
          </h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Tax</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">
            {taxAmount.toFixed(2)}
          </h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">
            {total.toFixed(2)}
          </h3>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Quote Header</h2>
            <p className="mt-1 text-sm text-slate-500">
              Main information for the quote document.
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
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium text-slate-600">Quote Number</label>
              <button
                type="button"
                onClick={() => setQuoteNumber(generateQuoteNumber())}
                className="rounded-xl bg-[#eef4ff] px-3 py-1 text-xs font-medium text-[#2563eb] transition hover:bg-[#dbeafe]"
              >
                Regenerate
              </button>
            </div>

            <input
              type="text"
              value={quoteNumber}
              onChange={(e) => setQuoteNumber(e.target.value)}
              placeholder="Enter quote number"
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
            <input
              type="text"
              value={status}
              readOnly
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Tax Rate (%)</label>
            <input
              type="number"
              min="0"
              value={taxRate}
              onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Customer Name
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Enter customer name"
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Customer Email
            </label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="Enter customer email"
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">Quote Date</label>
            <input
              type="date"
              value={quoteDate}
              onChange={(e) => setQuoteDate(e.target.value)}
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Valid Until
            </label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Lead Source
            </label>
            <input
              type="text"
              value={leadSource}
              onChange={(e) => setLeadSource(e.target.value)}
              placeholder="Website, Call, Email..."
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Opportunity Reference
            </label>
            <input
              type="text"
              value={opportunityReference}
              onChange={(e) => setOpportunityReference(e.target.value)}
              placeholder="Opportunity reference"
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>

          <div className="md:col-span-2 xl:col-span-3">
            <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write notes for this quote..."
              className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Quote Details</h2>
            <p className="mt-1 text-sm text-slate-500">
              Add the quote lines with quantity, unit price, and totals.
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
                <th className="px-3 py-2">Item Code</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2">Unit</th>
                <th className="px-3 py-2">Unit Price</th>
                <th className="px-3 py-2">Total</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="rounded-2xl bg-[#f8fafc]">
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={row.itemCode}
                      onChange={(e) => updateRow(row.id, 'itemCode', e.target.value)}
                      placeholder="Code"
                      className="w-full rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) => updateRow(row.id, 'description', e.target.value)}
                      placeholder="Description"
                      className="w-full rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="1"
                      value={row.quantity}
                      onChange={(e) =>
                        updateRow(row.id, 'quantity', Number(e.target.value) || 0)
                      }
                      className="w-full rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={row.unit}
                      onChange={(e) => updateRow(row.id, 'unit', e.target.value)}
                      placeholder="Unit"
                      className="w-full rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      value={row.unitPrice}
                      onChange={(e) =>
                        updateRow(row.id, 'unitPrice', Number(e.target.value) || 0)
                      }
                      className="w-full rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={row.total}
                      readOnly
                      className="w-full rounded-xl border border-[#dbe4f0] bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none"
                    />
                  </td>

                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="rounded-xl bg-[#ef4444] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#dc2626]"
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

      <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-[22px] bg-[#f8fafc] p-4">
            <p className="text-sm text-slate-500">Subtotal</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {subtotal.toFixed(2)}
            </p>
          </div>

          <div className="rounded-[22px] bg-[#f8fafc] p-4">
            <p className="text-sm text-slate-500">Tax ({taxRate}%)</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {taxAmount.toFixed(2)}
            </p>
          </div>

          <div className="rounded-[22px] bg-[#eef4ff] p-4">
            <p className="text-sm text-[#2563eb]">Total</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {total.toFixed(2)}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}