import { API_BASE_URL } from '../config/env'

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
    public retryAfter?: number,
  ) {
    super(message)
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

/** Single place for all HTTP calls: cookies, CSRF header, and error normalisation. */
export async function request<T>(path: string, { method = 'GET', body, signal }: RequestOptions = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal,
      credentials: 'include',
      cache: path === '/auth/me' ? 'no-store' : 'default',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'StorySpark' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network_error', "We can't reach the server. Check your connection and try again.")
  }

  const data: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const detail = (data as { detail?: unknown } | null)?.detail
    if (detail && typeof detail === 'object') {
      const d = detail as { code?: string; message?: string; fields?: Record<string, string>; retry_after?: number }
      throw new ApiError(res.status, d.code ?? 'error', d.message ?? 'Something went wrong.', d.fields, d.retry_after)
    }
    throw new ApiError(res.status, 'error', 'Something went wrong. Please try again.')
  }
  return data as T
}
