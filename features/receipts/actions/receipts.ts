'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { createClient } from '@/shared/lib/supabase/server'
import { receiptNumber } from '@/shared/lib/format'
import type { Receipt } from '@/shared/types'
import { renderReceipt } from '../lib/renderReceipt'

/** Public by design: knowing the order's random token is the permission. */
export async function getReceipt(token: string): Promise<Receipt | null> {
  if (!z.uuid().safeParse(token).success) return null

  const supabase = createClient(await cookies())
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

export async function downloadReceipt(token: string) {
  const receipt = await getReceipt(token)
  if (!receipt) return { error: 'No se encontró la nota de venta.' }

  const pdf = await renderReceipt(receipt)
  return {
    filename: `${receiptNumber(receipt.numero)}.pdf`,
    base64: pdf.toString('base64')
  }
}
