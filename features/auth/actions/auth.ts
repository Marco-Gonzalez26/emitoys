'use server'

import { createClient } from '@/shared/lib/supabase/server'
import { verifyAdmin } from '@/shared/lib/auth'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

const MIN_PASSWORD = 8

const ERRORS: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  weak_password: 'La contraseña es demasiado débil.',
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  otp_expired: 'El código es incorrecto o ya expiró.',
  signup_disabled: 'El registro no está disponible por ahora.',
  over_email_send_rate_limit:
    'Se enviaron demasiados correos. Espera unos minutos.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.'
}

function toMessage(error: { code?: string; message: string }) {
  const known = error.code ? ERRORS[error.code] : undefined
  if (known) return known

  console.error('Auth error:', error.code, error.message)
  return 'No se pudo completar la operación. Inténtalo de nuevo.'
}

async function getSupabase() {
  return createClient(await cookies())
}

/** Admins go to the panel, customers to their profile. */
async function redirectHome(
  supabase: Awaited<ReturnType<typeof getSupabase>>
): Promise<never> {
  redirect((await verifyAdmin(supabase)) ? '/admin/dashboard' : '/perfil')
}

export async function login(email: string, password: string) {
  const supabase = await getSupabase()

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error?.code === 'email_not_confirmed') {
    await supabase.auth.resend({ type: 'signup', email })
    return { needsCode: true }
  }
  if (error) return { error: toMessage(error) }

  return redirectHome(supabase)
}

export async function register(nombre: string, email: string, password: string) {
  if (!nombre.trim()) return { error: 'Escribe tu nombre.' }
  if (password.length < MIN_PASSWORD) {
    return { error: `La contraseña necesita al menos ${MIN_PASSWORD} caracteres.` }
  }

  const supabase = await getSupabase()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nombre: nombre.trim() } }
  })

  if (error) return { error: toMessage(error) }
  // A session here means email confirmation is turned off in Supabase.
  if (data.session) redirect('/perfil')

  return { needsCode: true }
}

export async function verifySignupCode(email: string, code: string) {
  const supabase = await getSupabase()

  const { error } = await supabase.auth.verifyOtp({
    email,
    token: code.trim(),
    type: 'email'
  })

  if (error) return { error: toMessage(error) }

  return redirectHome(supabase)
}

export async function resendSignupCode(email: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.auth.resend({ type: 'signup', email })

  return error ? { error: toMessage(error) } : {}
}

export async function requestPasswordReset(email: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.auth.resetPasswordForEmail(email)

  return error ? { error: toMessage(error) } : {}
}

export async function resetPassword(
  email: string,
  code: string,
  password: string
) {
  if (password.length < MIN_PASSWORD) {
    return { error: `La contraseña necesita al menos ${MIN_PASSWORD} caracteres.` }
  }

  const supabase = await getSupabase()

  // The code is single-use. If a previous attempt already consumed it and only
  // the password update failed, the session for this email is still open.
  const { data: auth } = await supabase.auth.getClaims()
  if (auth?.claims?.email !== email.trim().toLowerCase()) {
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code.trim(),
      type: 'recovery'
    })
    if (error) return { error: toMessage(error) }
  }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: toMessage(error) }

  return redirectHome(supabase)
}

export async function logout() {
  const supabase = await getSupabase()

  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect('/iniciar-sesion')

  await supabase.auth.signOut()
  redirect('/iniciar-sesion')
}

export async function getCurrentUser() {
  const supabase = await getSupabase()

  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return null

  const { data: profile } = await supabase
    .from('usuarios')
    .select('nombre')
    .eq('id', data.claims.sub)
    .maybeSingle()

  return {
    email: data.claims.email ?? '',
    nombre:
      (profile?.nombre as string | undefined) ??
      (data.claims.user_metadata?.nombre as string | undefined) ??
      ''
  }
}
