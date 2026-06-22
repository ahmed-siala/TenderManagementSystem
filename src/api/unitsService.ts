import { apiClient } from './axiosInstance'
import { endpoints } from './endpoints'
import { unwrapList } from './apiUtils'

export type UnitDto = {
  id?: string | number
  name?: string
  symbol?: string
  description?: string
}

export async function getUnits(): Promise<UnitDto[]> {
  const res = await apiClient.get<unknown>(endpoints.units)
  return unwrapList<UnitDto>(res.data)
}