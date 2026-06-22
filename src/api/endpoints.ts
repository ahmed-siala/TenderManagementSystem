export const API_BASE_URL = 'https://localhost:7159/api'

export const endpoints = {
  authLogin: '/Auth/login',
  users: '/Users',
  units: '/Units',
  opportunities: '/Opportunities',
  procurementRequests: '/ProcurementRequests',
  quotes: '/Quotes',
  orders: '/Orders',
} as const