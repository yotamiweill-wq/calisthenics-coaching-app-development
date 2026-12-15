'use server'

import { requireCoach } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

type FeedbackInput = {
  requestId: string
  ids: string[]
  kind: 'text' | 'image' | 'voice' | 'video'
  path: string | null
  mime: string | null
  duration: number | null
  body: string | null
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

const extensions: Record<string, string> = {'image/jpeg':'jpg', 'image/png':'png', 'audio/webm':'webm', 'audio/mp4':'m4a', 'audio/ogg':'ogg', 'video/webm':'webm', 'video/mp4':'mp4'}

export async function saveWorkoutNote(anchor: string, requestId: string, text: string) {
  const coach = await requireCoach()
  if (typeof anchor !== 'string' || !uuid.test(anchor) || typeof requestId !== 'string' || !uuid.test(requestId) || typeof text !== 'string' || !text.trim() || text.length > 2000) return false
  const client = await createClient()
  const body = text.trim()
  const {error} = await client.from('workout_notes').insert({workout_anchor: anchor, request_id: requestId, body})
  if (!error) return true
  if (error.code !== '23505') return false
  const {data} = await client.from('workout_notes').select('id').eq('coach_id', coach.id).eq('request_id', requestId).eq('workout_anchor', anchor).eq('body', body).maybeSingle()
  return Boolean(data)
}

export async function saveFeedback(input: FeedbackInput) {
  await requireCoach()
  const invalid = {error: 'פרטי המשוב אינם תקינים.', rejected: true}
  if (!input || typeof input.requestId !== 'string' || !uuid.test(input.requestId) || !Array.isArray(input.ids) || !input.ids.length || input.ids.length > 100 ||
    !input.ids.every(id => typeof id === 'string' && uuid.test(id)) ||
    !['text', 'voice', 'image', 'video'].includes(input.kind) ||
    (input.body !== null && (typeof input.body !== 'string' || input.body.length > 2000)) ||
    (input.path !== null && (typeof input.path !== 'string' || input.path.length > 180)) ||
    (input.mime !== null && (typeof input.mime !== 'string' || input.mime.length > 32)) ||
    (input.duration !== null && (!Number.isFinite(input.duration) || input.duration < 0))) return invalid
  const {ids, path, mime, kind} = input
  const body = input.body?.trim() || null
  const client = await createClient()
  const dbFailure = (error: {message: string}, rejected: boolean) => {
    console.error('Feedback database operation failed', error)
    return {error: error.message, rejected}
  }
  const {data: rows, error} = await client.from('submissions').select('id,trainee_id').in('id', ids)
  if (error) return dbFailure(error, true)
  const trainee = rows[0]?.trainee_id
  if (!trainee || rows.length !== ids.length || rows.some(row => row.trainee_id !== trainee)) return invalid
  if (kind === 'text') {
    if (!body || path || mime) return invalid
  } else {
    const prefix = `${trainee}/${ids[0]}/`
    const category = kind === 'voice' ? 'audio' : kind
    const ext = mime && extensions[mime]
    if (!ext || !mime?.startsWith(`${category}/`) || path !== `${prefix}${input.requestId}.${ext}` || !path) return invalid
    const {data: object, error: storageError} = await client.storage.from('feedback').info(path)
    if (storageError) return dbFailure(storageError, true)
    const storedType = object?.contentType ?? object?.metadata?.mimetype
    const size = Number(object?.size ?? object?.metadata?.size)
    if (storedType !== mime || !Number.isFinite(size) || size <= 0 || size > 50 * 1024 * 1024) return invalid
  }
  const save = await client.rpc('save_coach_feedback', {
    p_request: input.requestId, p_ids: ids, p_kind: kind, p_body: body, p_path: path,
  })
  if (save.error?.code === 'PF001') return {error: 'פג תוקף ההעלאה. נסו שוב.', rejected: true, code: 'upload_expired' as const}
  if (save.error) return dbFailure(save.error, false)
  return {error: null, rejected: false, feedbackIds: save.data}
}
