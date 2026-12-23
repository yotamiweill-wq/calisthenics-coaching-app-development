import { createClient } from '@/lib/supabase/client'

const CHUNK = 6 * 1024 * 1024
export const SIZE_ERROR = 'הקובץ גדול מדי להעלאה (חריגה ממגבלת האחסון).'

export function submissionError(cause: unknown, stage: string) {
  const e = cause as {message?: string; status?: number; statusCode?: string; code?: string; originalError?: unknown; cause?: unknown} | null
  const message = e?.message || String(cause)
  const code = e?.code || e?.statusCode || e?.status
  if (String(code) === '413' || /EntityTooLarge|payload too large|exceeded the maximum allowed size|file too large|maximum (?:file|upload) size/i.test(`${message} ${code}`)) return SIZE_ERROR
  if (!navigator.onLine || [cause, e?.originalError, e?.cause].some(err => err instanceof TypeError && /failed to fetch/i.test(err.message))) return 'אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב.'
  return `${stage}: ${message}${code ? ` (${code})` : ''}`
}

export async function uploadSubmissionVideo(file: File, path: string, progress: (percent: number) => void) {
  return uploadStorageMedia('submissions', file, path, progress)
}

export async function uploadStorageMedia(bucket: 'submissions' | 'feedback', file: Blob, path: string, progress: (percent: number) => void = () => {}) {
  const client = createClient()
  if (file.size <= CHUNK) {
    const { error } = await client.storage.from(bucket).upload(path, file, {contentType: file.type, upsert: false})
    if (error) throw error
    return
  }
  const { Upload } = await import('tus-js-client')
  const { data, error } = await client.auth.getSession()
  if (error) throw error
  if (!data.session) throw new Error('יש להתחבר מחדש כדי להעלות סרטון.')
  const endpoint = new URL('/storage/v1/upload/resumable', process.env.NEXT_PUBLIC_SUPABASE_URL!)
  const projectEndpoint = endpoint.href
  if (/^[a-z0-9]+\.supabase\.co$/.test(endpoint.hostname)) endpoint.hostname = endpoint.hostname.replace('.supabase.co', '.storage.supabase.co')
  await new Promise<void>((resolve, reject) => {
    let refreshNext = false
    let refreshed = false
    new Upload(file, {
      endpoint: endpoint.href,
      headers: {apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!},
      async onBeforeRequest(request) {
        const origin = new URL(request.getURL()).origin
        if (origin !== endpoint.origin && origin !== new URL(projectEndpoint).origin) throw new Error('כתובת העלאה לא תקינה.')
        const session = refreshNext ? await client.auth.refreshSession() : await client.auth.getSession()
        refreshNext = false
        if (session.error || !session.data.session || session.data.session.user.id !== data.session.user.id) throw new Error('יש להתחבר מחדש כדי להעלות סרטון.')
        request.setHeader('Authorization', `Bearer ${session.data.session.access_token}`)
      },
      onShouldRetry(error, _attempt, options) {
        const status = error.originalResponse?.getStatus() ?? 0
        // Only switch hosts while creating an empty session, never for an existing upload URL.
        if (!status && error.originalRequest?.getMethod() === 'POST' && error.originalRequest.getURL() === endpoint.href) {
          options.endpoint = projectEndpoint
        }
        if (status === 401 && !refreshed) { refreshed = refreshNext = true; return true }
        return status === 0 || status === 408 || status === 409 || status === 423 || status === 429 || status >= 500
      },
      metadata: {bucketName: bucket, objectName: path, contentType: file.type, cacheControl: '3600'},
      chunkSize: CHUNK, retryDelays: [1000, 3000, 5000, 10000, 20000], uploadDataDuringCreation: false,
      storeFingerprintForResuming: false,
      onProgress: (sent, total) => progress(Math.floor(100 * sent / total)),
      onSuccess: () => resolve(),
      onError(err) {
        const response = 'originalResponse' in err ? err.originalResponse : null
        const status = response?.getStatus()
        const message = !status ? 'לא ניתן היה להתחבר לאחסון. השאירו את החלון פתוח ונסו לשלוח שוב כשהחיבור יציב.'
          : status === 413 ? SIZE_ERROR
          : status === 401 || status === 403 ? 'אין הרשאה להעלות את הסרטון. בדקו שאתם מחוברים לחשבון הנכון.'
          : status === 429 ? 'יש עומס על שירות ההעלאות. המתינו מעט ונסו שוב.'
          : 'ההעלאה לא הושלמה. נסו שוב.'
        reject(Object.assign(new Error(message), {status}))
      },
    }).start()
  })
}
