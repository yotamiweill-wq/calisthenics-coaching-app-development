import 'server-only'
import { randomBytes } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'

type Admin = ReturnType<typeof createAdminClient>

// Call only from a verified coach action. Never look up or mutate an Auth user by email.
export async function releaseRemovedEmail(admin: Admin, id: string) {
  const { data: profile, error } = await admin.from('profiles').select('id').eq('id', id)
    .eq('role', 'trainee').not('removed_at', 'is', null).not('disabled_at', 'is', null).maybeSingle()
  if (error || !profile) throw new Error('Removed trainee unavailable')
  const alias = `removed-${id}@accounts.invalid`
  const auth = await admin.auth.admin.updateUserById(id, {
    email: alias, email_confirm: true, password: randomBytes(32).toString('base64url'), ban_duration: '876000h',
  })
  if (auth.error) throw new Error('Could not retire login')
  const invite = await admin.from('invites').update({email: null}).eq('user_id', id).not('accepted_at', 'is', null)
  if (invite.error) throw new Error('Could not release invitation')
  const archived = await admin.from('profiles').update({email: alias}).eq('id', id).eq('role', 'trainee').not('removed_at', 'is', null)
  if (archived.error) throw new Error('Could not release profile address')
}

export async function prepareInviteEmail(email: string) {
  const admin = createAdminClient()
  const { data, error } = await admin.from('profiles').select('id,email,role,removed_at,disabled_at')
    .ilike('email', email.replace(/[\\%_]/g, '\\$&'))
  if (error) throw new Error('Email lookup failed')
  const matches = data.filter(row => row.email.toLowerCase() === email)
  if (matches.some(row => row.role !== 'trainee' || !row.removed_at || !row.disabled_at)) return false
  for (const row of matches) await releaseRemovedEmail(admin, row.id)
  return true
}

async function emptyFolder(admin: Admin, bucket: string, prefix: string) {
  const store = admin.storage.from(bucket)
  for (;;) {
    const {data, error} = await store.list(prefix, {limit: 100})
    if (error) throw error
    if (!data.length) return
    const paths: string[] = []
    for (const entry of data) {
      if (!entry.name || entry.name.includes('/') || ['.', '..'].includes(entry.name)) throw new Error('Invalid storage key')
      const path = `${prefix}/${entry.name}`
      if (entry.id) paths.push(path)
      else await emptyFolder(admin, bucket, path)
    }
    if (paths.length) {
      const result = await store.remove(paths)
      if (result.error) throw result.error
    }
  }
}

export async function purgeExpiredTrainees(admin: Admin) {
  const cutoff = new Date(Date.now() - 14 * 86_400_000).toISOString()
  let failed = false
  let lastId: string | undefined
  for (;;) {
    const page = admin.from('profiles').select('id').eq('role', 'trainee')
      .not('disabled_at', 'is', null).lte('removed_at', cutoff).order('id').limit(50)
    const {data, error} = await (lastId === undefined ? page : page.gt('id', lastId))
    if (error) throw error
    if (!data.length) break
    // Advance by the last selected ID, even if its deletion fails.
    lastId = data[data.length - 1].id
    for (const {id} of data) {
      try {
        for (const bucket of ['submissions', 'feedback', 'programs']) await emptyFolder(admin, bucket, id)
        const invites = await admin.from('invites').delete().eq('user_id', id)
        if (invites.error) throw invites.error
        // The profile and dependent personal history cascade only after object deletion succeeds.
        const result = await admin.auth.admin.deleteUser(id)
        if (result.error) throw result.error
      } catch {
        failed = true
      }
    }
  }
  if (failed) throw new Error('Trainee retention cleanup incomplete')
}
