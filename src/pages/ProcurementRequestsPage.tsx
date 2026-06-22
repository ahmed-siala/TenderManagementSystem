import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DataTable } from '../components/DataTable'
import { ErrorState } from '../components/ErrorState'
import { LoadingState } from '../components/LoadingState'
import { ModuleHeader } from '../components/ModuleHeader'
import { getAuthRoles } from '../api/authService'
import {
  changeProcurementRequestStatus,
  createProcurementRequest,
  getProcurementRequests,
  type ProcurementRequestDto,
} from '../api/procurementRequestsService'

type RequestStatus = 'Draft' | 'Pending' | 'Approved' | 'Rejected'

type RequestDetail = {
  id: string
  description: string
  quantity: number
  unit: string
  estimatedPrice: number
  total: number
}

type OrderNavigationState = {
  fromOrder?: boolean
  order?: {
    id: number
    quoteId: number
    opportunityId: number
    title: string
    description?: string
    totalAmount: number
    status: string
    assignedProjectManagerId?: string
    assignedProjectManagerName?: string
    createdAt?: string
  }
}

function createRow(
  overrides?: Partial<Omit<RequestDetail, 'id' | 'total'>>,
): RequestDetail {
  const quantity = Number(overrides?.quantity ?? 1) || 0
  const estimatedPrice = Number(overrides?.estimatedPrice ?? 0) || 0

  return {
    id: crypto.randomUUID(),
    description: overrides?.description ?? '',
    quantity,
    unit: overrides?.unit ?? '',
    estimatedPrice,
    total: quantity * estimatedPrice,
  }
}

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

function getNeededDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 7)
  return date.toISOString().split('T')[0]
}

function generateRequestNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const random = Math.floor(100 + Math.random() * 900)
  return `PR-${year}${month}${day}-${random}`
}

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function getStatusLabel(status: number | string | undefined) {
  const numeric = Number(status)

  if (numeric === 0) return 'Pending'
  if (numeric === 1) return 'Approved'
  if (numeric === 2) return 'Rejected'

  return '—'
}

function normalizeRole(role: string) {
  return role.toLowerCase().replace(/[\s_-]+/g, '')
}

function getStatusClass(status: string) {
  if (status === 'Approved') return 'bg-emerald-100 text-emerald-700'
  if (status === 'Rejected') return 'bg-red-100 text-red-700'
  return 'bg-amber-100 text-amber-700'
}

export default function ProcurementRequestsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const navState = (location.state as OrderNavigationState) || {}

  const roles = getAuthRoles().map(normalizeRole)
  const isProjectManager = roles.some((r) => r.includes('projectmanager'))
  const isProcurement =
    roles.some((r) => r.includes('procurement')) ||
    roles.some((r) => r.includes('procurementofficer'))
  const isAdmin = roles.some((r) => r.includes('admin'))

  const canSubmitRequest = isProjectManager || isAdmin
  const canApproveReject = isProcurement || isAdmin
  const canCreatePurchaseOrder = isProcurement || isAdmin

  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<ProcurementRequestDto[]>([])

  const [requestNumber, setRequestNumber] = useState(generateRequestNumber())
  const [projectReference, setProjectReference] = useState('')
  const [requester, setRequester] = useState('')
  const [requestDate, setRequestDate] = useState(getTodayDate())
  const [neededDate, setNeededDate] = useState(getNeededDate())
  const [status, setStatus] = useState<RequestStatus>('Draft')
  const [notes, setNotes] = useState('')
  const [details, setDetails] = useState<RequestDetail[]>([createRow()])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadRequests = async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await getProcurementRequests()
      setRows(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load procurement requests.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  useEffect(() => {
    if (navState?.fromOrder && navState?.order) {
      const order = navState.order

      setProjectReference(
        order.opportunityId
          ? `ORD-${order.id} / OPP-${order.opportunityId}`
          : `ORD-${order.id}`,
      )

      setRequester(order.assignedProjectManagerName || '')
      setNotes(
        [
          `Created from Order #${order.id}`,
          order.title,
          order.description || '',
        ]
          .filter(Boolean)
          .join(' | '),
      )

      setDetails([
        createRow({
          description: order.title || 'Order request',
          quantity: 1,
          unit: 'lot',
          estimatedPrice: Number(order.totalAmount) || 0,
        }),
      ])

      setStatus('Draft')
    }
  }, [navState])

  const totalEstimatedCost = useMemo(() => {
    return details.reduce((sum, row) => sum + row.total, 0)
  }, [details])

  const pendingCount = useMemo(() => {
    return rows.filter((row) => Number(row.status) === 0).length
  }, [rows])

  const approvedCount = useMemo(() => {
    return rows.filter((row) => Number(row.status) === 1).length
  }, [rows])

  const rejectedCount = useMemo(() => {
    return rows.filter((row) => Number(row.status) === 2).length
  }, [rows])

  const updateDetail = (
    id: string,
    field: keyof Omit<RequestDetail, 'id' | 'total'>,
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
        const estimatedPrice = Number(updatedRow.estimatedPrice) || 0

        return {
          ...updatedRow,
          total: quantity * estimatedPrice,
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
    setRequestNumber(generateRequestNumber())
    setProjectReference('')
    setRequester('')
    setRequestDate(getTodayDate())
    setNeededDate(getNeededDate())
    setStatus('Draft')
    setNotes('')
    setDetails([createRow()])
  }

  const handleSaveDraft = () => {
    const payload = {
      header: {
        requestNumber,
        projectReference,
        requester,
        requestDate,
        neededDate,
        status,
        notes,
      },
      details,
      totalEstimatedCost,
    }

    console.log('Purchase request draft payload:', payload)
    alert('Purchase request draft is ready.')
  }

  const handleSubmitRequest = async () => {
    if (!projectReference.trim()) {
      alert('Project reference is required')
      return
    }

    const validDetails = details.filter(
      (row) => row.description.trim() && row.quantity > 0,
    )

    if (validDetails.length === 0) {
      alert('Add at least one valid request line')
      return
    }

    try {
      setIsSubmitting(true)

      await Promise.all(
        validDetails.map((row) =>
          createProcurementRequest({
            projectName: projectReference,
            materialName: row.description.trim(),
            quantity: Number(row.quantity),
            unit: row.unit || 'pcs',
            estimatedPrice: Number(row.estimatedPrice),
            supplierName: undefined,
            status: 0,
            requestDate: new Date(requestDate).toISOString(),
          }),
        ),
      )

      alert('Purchase request submitted successfully')
      handleReset()
      await loadRequests()
    } catch (err: any) {
      console.error(err)
      alert(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to submit purchase request',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleApproveRequest = async (id: number | string) => {
    try {
      await changeProcurementRequestStatus(id, 1)
      await loadRequests()
      alert('Purchase request approved successfully')
    } catch (err: any) {
      console.error(err)
      alert(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to approve purchase request',
      )
    }
  }

  const handleRejectRequest = async (id: number | string) => {
    try {
      await changeProcurementRequestStatus(id, 2)
      await loadRequests()
      alert('Purchase request rejected successfully')
    } catch (err: any) {
      console.error(err)
      alert(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to reject purchase request',
      )
    }
  }

  const handleCreatePurchaseOrder = (row: ProcurementRequestDto) => {
    navigate('/purchase-orders', {
      state: {
        fromPurchaseRequest: true,
        request: {
          id: row.id,
          projectName: row.projectName ?? '',
          materialName: row.materialName ?? '',
          quantity: row.quantity ?? 0,
          unit: row.unit ?? '',
          estimatedPrice: row.estimatedPrice ?? 0,
          supplierName: row.supplierName ?? '',
          status: row.status ?? '',
        },
      },
    })
  }

  if (loading) return <LoadingState label="Loading requests..." />
  if (error) return <ErrorState message={error} />

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <ModuleHeader
          title="Procurement Requests"
          description={
            isProjectManager
              ? 'Prepare and submit purchase requests with project item details.'
              : 'Review request queue, approve records, and move them to purchase orders.'
          }
          actionLabel="Save Draft"
          onAction={handleSaveDraft}
        />

        <div className="flex flex-wrap gap-3">
          {canSubmitRequest && (
            <button
              type="button"
              onClick={handleSubmitRequest}
              disabled={isSubmitting}
              className="rounded-2xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Request'}
            </button>
          )}
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Requests</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{rows.length}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Pending</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{pendingCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Approved</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{approvedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Rejected</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{rejectedCount}</h3>
        </div>
      </section>

      {canSubmitRequest && (
        <>
          <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Request Header</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Core request information and scheduling details.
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
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Request Number
                </label>
                <input
                  type="text"
                  value={requestNumber}
                  onChange={(e) => setRequestNumber(e.target.value)}
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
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
                  placeholder="Enter project reference"
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Requester
                </label>
                <input
                  type="text"
                  value={requester}
                  onChange={(e) => setRequester(e.target.value)}
                  placeholder="Project manager name"
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Request Date
                </label>
                <input
                  type="date"
                  value={requestDate}
                  onChange={(e) => setRequestDate(e.target.value)}
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">
                  Needed Date
                </label>
                <input
                  type="date"
                  value={neededDate}
                  onChange={(e) => setNeededDate(e.target.value)}
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-600">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as RequestStatus)}
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
                >
                  <option value="Draft">Draft</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div className="md:col-span-2 xl:col-span-3">
                <label className="mb-2 block text-sm font-medium text-slate-600">Notes</label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Write notes for this request..."
                  className="w-full rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-3 text-sm text-slate-900 outline-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Request Details</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add material lines with quantity, unit, and estimated cost.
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
                    <th className="px-3 py-2">Estimated Price</th>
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
                          value={row.estimatedPrice}
                          onChange={(e) =>
                            updateDetail(
                              row.id,
                              'estimatedPrice',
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
              <div className="w-full max-w-md rounded-[24px] border border-[#dbe4f0] bg-[#eef4ff] p-5">
                <div className="flex items-center justify-between py-2 text-base font-semibold text-slate-900">
                  <span>Total Estimated Cost</span>
                  <span className="text-xl">{totalEstimatedCost.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      <DataTable<ProcurementRequestDto>
        title="Requests Directory"
        columns={[
          {
            header: 'ID',
            render: (row) => row.id ?? '—',
            className: 'whitespace-nowrap',
          },
          {
            header: 'Project',
            render: (row) => row.projectName ?? '—',
          },
          {
            header: 'Requester',
            render: (row) => row.requestedByFullName ?? row.requestedByUserId ?? '—',
          },
          {
            header: 'Material',
            render: (row) => row.materialName ?? '—',
          },
          {
            header: 'Qty',
            render: (row) => row.quantity ?? '—',
          },
          {
            header: 'Unit',
            render: (row) => row.unit ?? '—',
          },
          {
            header: 'Estimated Price',
            render: (row) => row.estimatedPrice ?? '—',
          },
          {
            header: 'Status',
            render: (row) => {
              const currentStatus = getStatusLabel(row.status)
              return (
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(currentStatus)}`}>
                  {currentStatus}
                </span>
              )
            },
          },
          {
            header: 'Request Date',
            render: (row) => formatDate(row.requestDate),
            className: 'whitespace-nowrap',
          },
          {
            header: 'Action',
            render: (row) => {
              const statusValue = Number(row.status)
              const isApproved = statusValue === 1
              const isRejected = statusValue === 2

              return (
                <div className="flex flex-wrap gap-2">
                  {canApproveReject && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApproveRequest(row.id)}
                        disabled={isApproved || isRejected}
                        className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isApproved ? 'Approved' : 'Approve'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRejectRequest(row.id)}
                        disabled={isApproved || isRejected}
                        className="rounded-xl bg-red-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isRejected ? 'Rejected' : 'Reject'}
                      </button>
                    </>
                  )}

                  {canCreatePurchaseOrder && (
                    <button
                      type="button"
                      onClick={() => handleCreatePurchaseOrder(row)}
                      disabled={!isApproved}
                      className="rounded-xl bg-[#2563eb] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Create Purchase Order
                    </button>
                  )}

                  {!canApproveReject && !canCreatePurchaseOrder && (
                    <span className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">
                      Waiting for Procurement
                    </span>
                  )}
                </div>
              )
            },
          },
        ]}
        rows={rows}
        emptyMessage="No procurement requests found."
      />
    </div>
  )
}