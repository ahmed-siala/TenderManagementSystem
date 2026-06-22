  import { apiClient } from './axiosInstance'
  import { endpoints } from './endpoints'
  import { clearEmail, clearToken, getEmail, getToken, setEmail, setToken } from './tokenStorage'
  import { getApiErrorMessage } from './apiUtils'

  export type AuthUser = {
    userId?: string
    email?: string
    fullName?: string
    roles?: string[]
  }

  export type LoginResult = {
    token: string
    user?: AuthUser
  }

  type LoginApiResponse = {
    success: boolean
    message?: string
    data?: {
      userId?: string
      email?: string
      fullName?: string
      token?: string
      expiresAt?: string
      roles?: string[]
    }
    errors?: string[]
  }

  export async function login(
    email: string,
    password: string,
    rememberMe: boolean,
  ): Promise<LoginResult> {
    try {
      const res = await apiClient.post<LoginApiResponse>(endpoints.authLogin, {
        email,
        password,
      })

      const result = res.data

      if (!result.success) {
        throw new Error(result.message || 'Login failed')
      }

      const token = result.data?.token
      if (!token) {
        throw new Error('Authentication token missing from server response.')
      }

      setToken(token)

      if (rememberMe) setEmail(email)
      else clearEmail()

      const roles = result.data?.roles ?? []
      localStorage.setItem('roles', JSON.stringify(roles))

      const user: AuthUser | undefined = result.data
        ? {
            userId: result.data.userId,
            email: result.data.email,
            fullName: result.data.fullName,
            roles,
          }
        : undefined

      localStorage.setItem('authUser', JSON.stringify(user ?? {}))

      return { token, user }
    } catch (err) {
      throw new Error(getApiErrorMessage(err))
    }
  }

  export function logout(): void {
    clearToken()
    clearEmail()
    localStorage.removeItem('roles')
    localStorage.removeItem('authUser')
    window.dispatchEvent(new Event('auth:logout'))
    window.location.href = '/login'
  }

  export function isAuthenticated(): boolean {
    return !!getToken()
  }

  export function getAuthEmail(): string | null {
    const raw = localStorage.getItem('authUser')
    if (raw) {
      try {
        const user = JSON.parse(raw) as AuthUser
        if (user.email) return user.email
      } catch {
        // ignore parse error
      }
    }

    return getEmail()
  }

  export function getAuthUserLabel(): string {
    const raw = localStorage.getItem('authUser')
    if (raw) {
      try {
        const user = JSON.parse(raw) as AuthUser
        if (user.fullName) return user.fullName
        if (user.email) return user.email
      } catch {
        // ignore parse error
      }
    }

    const email = getEmail()
    if (email) return email
    return 'Administrator'
  }

  export function getAuthRoles(): string[] {
    const raw = localStorage.getItem('roles')
    if (!raw) return []

    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }