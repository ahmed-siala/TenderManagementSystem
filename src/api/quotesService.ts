import { apiClient } from './axiosInstance'
import { endpoints } from './endpoints'

export const quotesService = {
  async getAll() {
    const res = await apiClient.get(endpoints.quotes)
    return res.data.data
  },

  async getById(id: number) {
    const res = await apiClient.get(`${endpoints.quotes}/${id}`)
    return res.data.data
  },

  async create(payload: any) {
    const res = await apiClient.post(endpoints.quotes, payload)
    return res.data.data
  },

  async update(id: number, payload: any) {
    const res = await apiClient.put(`${endpoints.quotes}/${id}`, payload)
    return res.data.data
  },

  async changeStatus(id: number, status: string) {
    const res = await apiClient.patch(`${endpoints.quotes}/${id}/status`, { status })
    return res.data.data
  },

  async convertToProject(id: number) {
    const res = await apiClient.post(`${endpoints.quotes}/${id}/convert-to-project`)
    return res.data.data
  },

  async convertToOrder(id: number) {
    const res = await apiClient.post(`${endpoints.quotes}/${id}/convert-to-order`)
    return res.data.data
  },

  async delete(id: number) {
    const res = await apiClient.delete(`${endpoints.quotes}/${id}`)
    return res.data.data
  },
}