import axios from 'axios'
import { API_BASE_URL } from './endpoints'
import { getToken, clearToken } from './tokenStorage'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getToken()

  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }

  console.log('REQUEST URL =>', `${config.baseURL}${config.url}`)

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API ERROR STATUS =>', error?.response?.status)
    console.error('API ERROR URL =>', error?.config?.baseURL + error?.config?.url)
    console.error('API ERROR DATA =>', error?.response?.data)

    if (error?.response?.status === 401) {
      clearToken()
      window.dispatchEvent(new Event('auth:logout'))
      window.location.href = '/login'
    }

    return Promise.reject(error)
  },
)