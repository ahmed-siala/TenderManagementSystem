export function getRoles(): string[] {
  const raw = localStorage.getItem('roles')
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function hasRole(role: string): boolean {
  return getRoles().some((r) => r.toLowerCase() === role.toLowerCase())
}

export function hasAnyRole(roles: string[]): boolean {
  const currentRoles = getRoles().map((r) => r.toLowerCase())
  return roles.some((role) => currentRoles.includes(role.toLowerCase()))
}