import { apiClient } from './axiosInstance'
import { endpoints } from './endpoints'

export const ordersService = {
  async getAll() {
    const res = await apiClient.get(endpoints.orders)
    console.log('ORDERS RESPONSE:', res.data)
    return Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : []
  },

  async getMy() {
    const res = await apiClient.get(`${endpoints.orders}/my`)
    return Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : []
  },

  async getById(id: number) {
    const res = await apiClient.get(`${endpoints.orders}/${id}`)
    return res.data?.data ?? res.data
  },

  async createFromQuote(quoteId: number) {
    const res = await apiClient.post(`${endpoints.orders}/from-quote`, { quoteId })
    return res.data?.data ?? res.data
  },

  async assign(orderId: number, projectManagerId: string) {
    const res = await apiClient.put(`${endpoints.orders}/${orderId}/assign`, {
      projectManagerId,
    })
    return res.data?.data ?? res.data
  },
}