import { apiClient } from './axiosInstance'
import { endpoints } from './endpoints'
import { unwrapList } from './apiUtils'

export type UserDto = {
  id?: string | number
  email?: string
  fullName?: string
  userName?: string
  isActive?: boolean
  createdAt?: string
  roles?: string[]
}

export async function getUsers(): Promise<UserDto[]> {
  const res = await apiClient.get<unknown>(endpoints.users)
  return unwrapList<UserDto>(res.data)
}