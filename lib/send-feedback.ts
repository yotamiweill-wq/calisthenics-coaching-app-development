import { createClient } from '@/lib/supabase/client'
import { saveFeedback } from '@/app/coach/feedback-actions'
import { uploadStorageMedia } from '@/lib/upload-submission-video'
import type { FeedbackKind } from '@/lib/calisthenics'

interface SendFeedbackInput {
  /** Every submission this feedback applies to. More than one means a whole-workout-day review. */
  submissionIds: string[]
  traineeId: string
  coachId: string
  kind: FeedbackKind
  body?: string | null
  media?: { blob: Blob; extension: string; contentType: string; duration?: number }
}

export async function sendFeedback(input: SendFeedbackInput): Promise<string | null> {
  if (input.submissionIds.length === 0) return 'לא נבחרו סרטונים.'

  try {
    const media = input.media
    let path: string | null = null
    const mime = media?.contentType.split(';')[0].trim().toLowerCase() ?? null
    if (media && mime) {
      if (!media.blob.size) return 'קובץ המשוב ריק. בחרו קובץ או הקליטו מחדש.'
      if (media.blob.size > 50 * 1024 * 1024) return 'קובץ המשוב גדול מדי להעלאה.'
      path = `${input.traineeId}/${input.submissionIds[0]}/${crypto.randomUUID()}.${media.extension}`
      await uploadStorageMedia('feedback', media.blob.slice(0, media.blob.size, mime), path)
    }
    const result = await saveFeedback({ids: input.submissionIds, kind: input.kind, path, mime, duration: media?.duration ?? null, body: input.body?.trim() || null})
    if (result.error) {
      if (path && result.rejected) await createClient().storage.from('feedback').remove([path])
      throw new Error(result.error)
    }
    return null
  } catch (error) {
    console.error('Feedback submission failed', error)
    const e = error as {message?: string; status?: number; statusCode?: string; code?: string}
    const message = e?.message || String(error)
    if (Number(e?.statusCode ?? e?.status) === 413 || /EntityTooLarge|payload too large|maximum allowed size|file too large/i.test(`${message} ${e?.code}`)) return 'קובץ המשוב גדול מדי להעלאה.'
    if (!navigator.onLine || e?.status === 0 || /failed to fetch|network(?:error| request failed| error)|load failed|failed to send request/i.test(message)) return 'אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב.'
    return `שמירת המשוב נכשלה: ${message}`
  }
}

export async function setReviewed(submissionIds: string[], reviewed: boolean): Promise<string | null> {
  const { error } = await createClient()
    .from('submissions')
    .update({
      status: reviewed ? 'reviewed' : 'pending',
      reviewed_at: reviewed ? new Date().toISOString() : null,
    })
    .in('id', submissionIds)
  return error ? 'עדכון הסטטוס נכשל.' : null
}
