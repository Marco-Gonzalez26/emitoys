import { sendNotification } from 'web-push'
import type { SupabaseClient } from '@supabase/supabase-js'
import { SITE_URL } from './site'

/**
 * Sends to every browser the user subscribed. The client must be allowed to
 * read those rows (the owner or an admin).
 */
export async function sendPush(
  supabase: SupabaseClient,
  userId: string,
  message: { title: string; body: string; url: string }
) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) return

  const { data, error } = await supabase
    .from('suscripciones_push')
    .select('endpoint, p256dh, auth')
    .eq('usuario_id', userId)
  if (error) throw error
  if (!data.length) return

  // The subject must be https or mailto, which rules out a local SITE_URL
  const subject = SITE_URL.startsWith('https') ? SITE_URL : 'https://emitoys.net'
  const vapidDetails = { subject, publicKey, privateKey }

  await Promise.all(
    data.map(async ({ endpoint, p256dh, auth }) => {
      try {
        await sendNotification(
          { endpoint, keys: { p256dh, auth } },
          JSON.stringify(message),
          { vapidDetails }
        )
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode
        // The browser revoked this subscription
        if (status === 404 || status === 410) {
          await supabase.from('suscripciones_push').delete().eq('endpoint', endpoint)
        } else {
          console.error('Push error:', err)
        }
      }
    })
  )
}
