'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { createClient } from '@/shared/lib/supabase/server'

const subscriptionSchema = z.object({
  endpoint: z.url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) })
})

async function getSession() {
  const supabase = createClient(await cookies())
  const { data } = await supabase.auth.getClaims()
  return { supabase, userId: data?.claims.sub }
}

export async function savePushSubscription(input: unknown) {
  const { supabase, userId } = await getSession()
  if (!userId) return { error: 'Inicia sesión de nuevo.' }

  const parsed = subscriptionSchema.safeParse(input)
  if (!parsed.success) return { error: 'Este navegador no es compatible.' }

  const { error } = await supabase.rpc('guardar_suscripcion', {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth: parsed.data.keys.auth
  })
  if (error) {
    console.error('Error saving push subscription:', error)
    return { error: 'No se pudieron activar las notificaciones.' }
  }
  return {}
}

/** Whether this browser's subscription belongs to the signed-in user. */
export async function hasPushSubscription(endpoint: string) {
  const { supabase, userId } = await getSession()
  if (!userId) return false

  const { data } = await supabase
    .from('suscripciones_push')
    .select('endpoint')
    .eq('endpoint', endpoint)
    .eq('usuario_id', userId)
    .maybeSingle()
  return Boolean(data)
}

export async function removePushSubscription(endpoint: string) {
  const { supabase, userId } = await getSession()
  if (!userId) return

  await supabase
    .from('suscripciones_push')
    .delete()
    .eq('endpoint', endpoint)
    .eq('usuario_id', userId)
}
