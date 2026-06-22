import { apiClient } from './axiosInstance'
import { endpoints } from './endpoints'
import { unwrapList } from './apiUtils'

export type OpportunityDto = {
  id?: string | number
  title?: string
  description?: string
  clientName?: string
  estimatedCost?: number
  expectedRevenue?: number
  type?: string
  status?: string | number
  startDate?: string
  start_time?: string
  endDate?: string
  end_time?: string
  createdAt?: string
}

export type CreateOpportunityDto = {
  title: string
  description?: string
  clientName: string
  estimatedCost: number
  expectedRevenue: number
  status: number
}

function unwrapItem<T>(payload: any): T {
  if (payload?.data) return payload.data as T
  return payload as T
}

export async function getOpportunities(): Promise<OpportunityDto[]> {
  const res = await apiClient.get<unknown>(endpoints.opportunities)
  return unwrapList<OpportunityDto>(res.data)
}

export async function createOpportunity(
  payload: CreateOpportunityDto,
): Promise<OpportunityDto> {
  const res = await apiClient.post(endpoints.opportunities, payload)
  return unwrapItem<OpportunityDto>(res.data)
}

export async function importOpportunity(
  file: File,
): Promise<CreateOpportunityDto> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await apiClient.post(
    `${endpoints.opportunities}/import`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  )

  return unwrapItem<CreateOpportunityDto>(res.data)
}