import type { createClient } from '@/shared/lib/supabase/server'

type SupabaseServerClient = ReturnType<typeof createClient>

/** Server-side role check. Every admin Server Action must call it. */
export async function verifyAdmin(supabase: SupabaseServerClient) {
  const { data: auth } = await supabase.auth.getClaims()
  if (!auth?.claims) return false

  const { data: profile } = await supabase
    .from('usuarios')
    .select('tipo_usuario')
    .eq('id', auth.claims.sub)
    .single()

  return profile?.tipo_usuario === 'admin'
}
