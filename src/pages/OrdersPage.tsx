import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ModuleHeader } from '../components/ModuleHeader'
import { ordersService } from '../api/ordersService'
import { getAuthRoles } from '../api/authService'

type OrderDetail = {
  id?: number | string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  total: number
}

type OrderItem = {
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
  details?: OrderDetail[]
}

function normalizeRole(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, '')
}

function formatDate(value?: string) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString()
}

function getStatusTone(status?: string) {
  const normalized = (status || '').toLowerCase()

  if (normalized.includes('assigned')) return 'bg-blue-100 text-blue-700'
  if (normalized.includes('completed')) return 'bg-emerald-100 text-emerald-700'
  if (normalized.includes('pending')) return 'bg-amber-100 text-amber-700'
  return 'bg-slate-100 text-slate-700'
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [expandedOrderIds, setExpandedOrderIds] = useState<number[]>([])

  const navigate = useNavigate()

  const roles = getAuthRoles().map(normalizeRole)
  const isAdmin = roles.some((r) => r.includes('admin'))
  const isSales = roles.some((r) => r.includes('sales'))
  const isProjectManager = roles.some((r) => r.includes('projectmanager'))

  useEffect(() => {
    const loadOrders = async () => {
      try {
        setIsLoading(true)

        let data: any[] = []

        if (isProjectManager) {
          data = await ordersService.getMy()
        } else {
          data = await ordersService.getAll()
        }

        setOrders(Array.isArray(data) ? data : [])
      } catch (error) {
        console.error(error)
        setOrders([])
      } finally {
        setIsLoading(false)
      }
    }

    loadOrders()
  }, [isProjectManager])

  const totalOrders = useMemo(() => orders.length, [orders])

  const assignedCount = useMemo(() => {
    return orders.filter((o) => !!o.assignedProjectManagerId).length
  }, [orders])

  const openCount = useMemo(() => {
    return orders.filter((o) => (o.status || '').toLowerCase() !== 'completed').length
  }, [orders])

  const toggleExpand = (orderId: number) => {
    setExpandedOrderIds((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId],
    )
  }

  const handleCreatePR = (order: OrderItem) => {
    navigate('/procurement-requests', {
      state: {
        fromOrder: true,
        order,
      },
    })
  }

  const canCreatePR = (order: OrderItem) => {
    return isProjectManager && !!order.assignedProjectManagerId
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Orders"
        description={
          isProjectManager
            ? 'View assigned orders and continue the workflow with purchase requests.'
            : 'Track created orders and their assignment state.'
        }
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Total Orders</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{totalOrders}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Assigned</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{assignedCount}</h3>
        </div>

        <div className="rounded-[24px] border border-[#e7ebf3] bg-white p-5 shadow-[0_14px_35px_rgba(15,23,42,0.05)]">
          <p className="text-sm text-slate-500">Open Orders</p>
          <h3 className="mt-2 text-3xl font-semibold text-slate-900">{openCount}</h3>
        </div>
      </section>

      <section className="space-y-4">
        {isLoading ? (
          <div className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 text-sm text-slate-500 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 text-sm text-slate-500 shadow-[0_18px_45px_rgba(15,23,42,0.06)]">
            No orders found.
          </div>
        ) : (
          orders.map((order) => {
            const isExpanded = expandedOrderIds.includes(order.id)
            const details = Array.isArray(order.details) ? order.details : []

            return (
              <div
                key={order.id}
                className="rounded-[28px] border border-[#e7ebf3] bg-white p-6 shadow-[0_18px_45px_rgba(15,23,42,0.06)]"
              >
                <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                  <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Order ID
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {order.id}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Title
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {order.title || '—'}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Quote ID
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {order.quoteId ?? '—'}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Opportunity ID
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {order.opportunityId ?? '—'}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Total Amount
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {Number(order.totalAmount || 0).toFixed(2)}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Status
                      </p>
                      <p className="mt-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusTone(
                            order.status,
                          )}`}
                        >
                          {order.status || '—'}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Assigned PM
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {order.assignedProjectManagerName || 'Not assigned'}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#f8fafc] p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Created At
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => toggleExpand(order.id)}
                      className="rounded-2xl border border-[#dbe4f0] bg-[#f8fafc] px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-[#eef4ff]"
                    >
                      {isExpanded ? 'Hide Lines' : 'View Lines'}
                    </button>

                    {canCreatePR(order) ? (
                      <button
                        type="button"
                        onClick={() => handleCreatePR(order)}
                        className="rounded-2xl bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
                      >
                        Create Purchase Request
                      </button>
                    ) : isSales || isAdmin ? (
                      <button
                        type="button"
                        disabled
                        className="cursor-not-allowed rounded-2xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-400"
                      >
                        Waiting for Project Manager
                      </button>
                    ) : null}
                  </div>
                </div>

                {order.description ? (
                  <div className="mt-5 rounded-2xl border border-[#edf1f7] bg-[#fbfcfe] p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Description
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {order.description}
                    </p>
                  </div>
                ) : null}

                {isExpanded && (
                  <div className="mt-5 rounded-2xl border border-[#edf1f7] bg-[#fbfcfe] p-4">
                    <div className="mb-4">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Order Line Details
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        The order should reflect quote lines: description, quantity,
                        unit, unit price, and line total.
                      </p>
                    </div>

                    {details.length === 0 ? (
                      <p className="text-sm text-amber-600">
                        No line items are coming from backend yet. To fully match the
                        professor requirement, the backend order DTO should include copied
                        quote details.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full border-separate border-spacing-y-3">
                          <thead>
                            <tr className="text-left text-sm text-slate-400">
                              <th className="px-3 py-2">Description</th>
                              <th className="px-3 py-2">Qty</th>
                              <th className="px-3 py-2">Unit</th>
                              <th className="px-3 py-2">Unit Price</th>
                              <th className="px-3 py-2">Total</th>
                            </tr>
                          </thead>

                          <tbody>
                            {details.map((detail, index) => (
                              <tr
                                key={detail.id ?? `${order.id}-${index}`}
                                className="rounded-2xl bg-white"
                              >
                                <td className="px-3 py-3 text-sm text-slate-700">
                                  {detail.description || '—'}
                                </td>
                                <td className="px-3 py-3 text-sm text-slate-700">
                                  {Number(detail.quantity || 0)}
                                </td>
                                <td className="px-3 py-3 text-sm text-slate-700">
                                  {detail.unit || '—'}
                                </td>
                                <td className="px-3 py-3 text-sm text-slate-700">
                                  {Number(detail.unitPrice || 0).toFixed(2)}
                                </td>
                                <td className="px-3 py-3 text-sm font-semibold text-slate-900">
                                  {Number(detail.total || 0).toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </section>
    </div>
  )
}