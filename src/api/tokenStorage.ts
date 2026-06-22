const TOKEN_KEY = 'integrated-tender-platform.token'
const EMAIL_KEY = 'integrated-tender-platform.email'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(EMAIL_KEY)
}

export function clearEmail(): void {
  localStorage.removeItem(EMAIL_KEY)
}

export function getEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY)
}

export function setEmail(email: string): void {
  localStorage.setItem(EMAIL_KEY, email)
}

