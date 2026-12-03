import { createHash, timingSafeEqual } from 'node:crypto'
import { purgeExpiredTrainees } from '@/lib/removed-trainees'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export const maxDuration = 60

export async function GET(request: Request) {
  const deadline = Date.now() + (maxDuration - 10) * 1000
  const secret = process.env.CRON_SECRET
  const digest = (value: string) => createHash('sha256').update(value).digest()
  if (!secret || !timingSafeEqual(digest(request.headers.get('authorization') ?? ''), digest(`Bearer ${secret}`))) {
    return new Response(null, {status: 401})
  }
  const client = createAdminClient()
  const retention = await purgeExpiredTrainees(client).then(() => true, () => false)
  const {data, error} = await client.rpc('expired_submission_uploads')
  if (error) return new Response(null, {status: 503})
  const paths = (data as {path: string}[]).map(row => row.path)
  if (paths.length) {
    const result = await client.storage.from('submissions').remove(paths)
    if (result.error) return new Response(null, {status: 503})
  }
  do {
    const feedback = await client.rpc('expired_feedback_uploads')
    if (feedback.error) return new Response(null, {status: 503})
    const abandoned = (feedback.data as {path: string}[]).map(row => row.path)
    if (abandoned.length && (await client.storage.from('feedback').remove(abandoned)).error) {
      return new Response(null, {status: 503})
    }
    if (abandoned.length < 100) break
    if (Date.now() >= deadline) {
      console.warn('Feedback cleanup reached its time budget; the next scheduled run will resume.')
      break
    }
  } while (true)
  return new Response(null, {status: retention ? 204 : 503})
}
