import { apiClient } from './axiosInstance'
import { endpoints } from './endpoints'

export type ProcurementStatus = 0 | 1 | 2

export type ProcurementRequestDto = {
  id: number | string
  projectName?: string
  requestedByUserId?: string
  requestedByFullName?: string
  materialName?: string
  quantity?: number
  unit?: string
  estimatedPrice?: number
  supplierName?: string
  status?: number | string
  requestDate?: string
}

export type CreateProcurementRequestDto = {
  projectName: string
  materialName: string
  quantity: number
  unit?: string
  estimatedPrice: number
  supplierName?: string
  status: ProcurementStatus
  requestDate?: string
}

export async function getProcurementRequests(): Promise<ProcurementRequestDto[]> {
  const res = await apiClient.get(endpoints.procurementRequests)
  return res?.data?.data ?? []
}

export async function createProcurementRequest(
  payload: CreateProcurementRequestDto,
): Promise<ProcurementRequestDto> {
  const res = await apiClient.post(endpoints.procurementRequests, payload)
  return res?.data?.data
}

export async function changeProcurementRequestStatus(
  id: number | string,
  status: ProcurementStatus,
): Promise<ProcurementRequestDto> {
  const res = await apiClient.patch(
    `${endpoints.procurementRequests}/${id}/status`,
    { status },
  )
  return res?.data?.data
}