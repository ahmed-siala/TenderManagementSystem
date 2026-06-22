export function unwrapList<T = unknown>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[]

  const obj = data as Record<string, unknown> | null
  const items = obj?.items
  if (Array.isArray(items)) return items as T[]

  const nestedData = obj?.data
  if (Array.isArray(nestedData)) return nestedData as T[]

  return []
}

export function getApiErrorMessage(error: unknown): string {
  const err = error as
    | {
        response?: { data?: { message?: unknown; error?: unknown; title?: unknown } }
        message?: unknown
      }
    | undefined

  const message =
    err?.response?.data?.message ??
    err?.response?.data?.error ??
    err?.response?.data?.title ??
    err?.message

  if (typeof message === 'string' && message.trim().length > 0) {
    return message
  }

  return 'Something went wrong. Please try again.'
}

