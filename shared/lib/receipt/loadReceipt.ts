import type { SupabaseClient } from '@supabase/supabase-js'
import type { Receipt } from '@/shared/types'

/** Public by design: knowing the order's random token is the permission. */
export async function loadReceipt(
  supabase: SupabaseClient,
  token: string
): Promise<Receipt | null> {
  const [{ data, error }, { data: config }] = await Promise.all([
    supabase.rpc('nota_publica', { p_token: token }),
    supabase
      .from('configuracion')
      .select('clave, valor')
      .in('clave', [
        'negocio_nombre',
        'negocio_identificacion',
        'negocio_direccion',
        'whatsapp',
        'correo'
      ])
  ])

  if (error) console.error('Error fetching receipt:', error)
  if (!data) return null

  const value = (key: string) =>
    config?.find((row) => row.clave === key)?.valor ?? ''

  return {
    ...(data as Omit<Receipt, 'negocio'>),
    negocio: {
      nombre: value('negocio_nombre') || 'EmiToys',
      identificacion: value('negocio_identificacion'),
      direccion: value('negocio_direccion'),
      telefono: value('whatsapp'),
      correo: value('correo')
    }
  }
}
