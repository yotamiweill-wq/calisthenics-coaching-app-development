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

const expiredUpload = Symbol('expired upload')

export function createFeedbackSender() {
  let previous: { key: string; blob?: Blob; id: string } | undefined
  let sending = false
  async function send(input: SendFeedbackInput): Promise<string | null> {
    if (sending) return 'שליחת המשוב כבר מתבצעת.'
    sending = true
    try {
      const blob = input.media?.blob
      // Frame captures are re-encoded on retry, so object identity alone is insufficient.
      const fingerprint = input.kind === 'image' && blob && !(blob instanceof File)
        ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))).join('.') : null
      const key = JSON.stringify([input.coachId, input.traineeId, input.submissionIds, input.kind, input.body, fingerprint])
      const retry = previous?.key === key && (fingerprint !== null || previous.blob === blob)
      if (!retry) previous = { key, blob, id: crypto.randomUUID() }
      let result = await sendFeedback(input, previous!.id, retry)
      if (result === expiredUpload) {
        previous = { key, blob, id: crypto.randomUUID() }
        result = await sendFeedback(input, previous.id, false)
        if (result === expiredUpload) {
          previous = undefined
          return 'פג תוקף ההעלאה. נסו שוב.'
        }
      }
      if (!result && !blob) previous = undefined
      return result
    } catch {
      return 'לא ניתן להכין את המשוב. נסו שוב.'
    } finally { sending = false }
  }
  return Object.assign(send, { reset: () => { previous = undefined } })
}

async function sendFeedback(input: SendFeedbackInput, requestId: string, retry: boolean): Promise<string | null | typeof expiredUpload> {
  if (input.submissionIds.length === 0) return 'לא נבחרו סרטונים.'

  try {
    const media = input.media
    let path: string | null = null
    const mime = media?.contentType.split(';')[0].trim().toLowerCase() ?? null
    if (media && mime) {
      if (!media.blob.size) return 'קובץ המשוב ריק. בחרו קובץ או הקליטו מחדש.'
      if (media.blob.size > 50 * 1024 * 1024) return 'קובץ המשוב גדול מדי להעלאה.'
      path = `${input.traineeId}/${input.submissionIds[0]}/${requestId}.${media.extension}`
      const object = retry ? (await createClient().storage.from('feedback').info(path)).data : null
      if (!object) await uploadStorageMedia('feedback', media.blob.slice(0, media.blob.size, mime), path)
      else if (Number(object.size ?? object.metadata?.size) !== media.blob.size || (object.contentType ?? object.metadata?.mimetype) !== mime) throw new Error('הקובץ השמור אינו תואם למשוב.')
    }
    const result = await saveFeedback({requestId, ids: input.submissionIds, kind: input.kind, path, mime, duration: media?.duration ?? null, body: input.body?.trim() || null})
    if ('code' in result && result.code === 'upload_expired') return expiredUpload
    if (result.error) {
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
  const { error } = await createClient().rpc('set_coach_reviewed', { p_ids: submissionIds, p_reviewed: reviewed })
  return error ? 'עדכון הסטטוס נכשל.' : null
}
