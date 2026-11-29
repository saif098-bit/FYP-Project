import { ApiError } from '../api/client'
import { filenameFromDisposition } from './experience'

async function apiErrorFrom(res: Response): Promise<ApiError> {
  const data: unknown = await res.json().catch(() => null)
  const d = (data as { detail?: { code?: string; message?: string } } | null)?.detail
  if (d && typeof d === 'object') return new ApiError(res.status, d.code ?? 'error', d.message ?? 'The file could not be downloaded.')
  return new ApiError(res.status, 'error', 'The file could not be downloaded. Please try again.')
}

async function fetchOrThrow(url: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(url, { credentials: 'include', ...init })
  } catch {
    throw new ApiError(0, 'network_error', "We can't reach the server. Check your connection and try again.")
  }
  if (!res.ok) throw await apiErrorFrom(res)
  return res
}

function triggerDownload(href: string, filename?: string) {
  const a = document.createElement('a')
  a.href = href
  if (filename) a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/** Checks that the file exists (a 1-byte range request) before handing the real download to the browser, so a missing file shows a message instead of saving an error page. */
export async function downloadVideo(url: string): Promise<void> {
  const probe = await fetchOrThrow(url, { headers: { Range: 'bytes=0-0' } })
  void probe.body?.cancel()
  triggerDownload(url)
}

export async function downloadPdf(url: string, fallbackName = 'comic-recap.pdf'): Promise<void> {
  const res = await fetchOrThrow(url)
  const blob = await res.blob()
  const objectUrl = URL.createObjectURL(blob)
  triggerDownload(objectUrl, filenameFromDisposition(res.headers.get('Content-Disposition')) ?? fallbackName)
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000)
}
