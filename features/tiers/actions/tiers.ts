'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/shared/lib/supabase/server'
import { verifyAdmin } from '@/shared/lib/auth'
import { COUNTED_STATUSES } from '@/shared/lib/tiers'
import type { Tier } from '@/shared/types'

const tiersSchema = z.array(
  z.object({
    codigo: z.string(),
    nombre: z.string().trim().min(1, 'Cada nivel necesita un nombre.'),
    min_ordenes: z.number().int().min(0, 'Las órdenes no pueden ser negativas.'),
    beneficios: z.string()
  })
)

export async function getTiers(): Promise<Tier[]> {
  const supabase = createClient(await cookies())
  const { data, error } = await supabase
    .from('niveles')
    .select('codigo, nombre, min_ordenes, beneficios')
    .order('min_ordenes')

  if (error) console.error('Error fetching tiers:', error)
  return (data ?? []) as Tier[]
}

/** RLS limits the count to your own orders unless you are an admin. */
export async function countCustomerOrders(clienteId: string): Promise<number> {
  const supabase = createClient(await cookies())
  const { count } = await supabase
    .from('ordenes')
    .select('id', { count: 'exact', head: true })
    .eq('cliente_id', clienteId)
    .in('estado', COUNTED_STATUSES)

  return count ?? 0
}

export async function updateTiers(input: Tier[]) {
  const supabase = createClient(await cookies())
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }

  const parsed = tiersSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const thresholds = parsed.data.map((t) => t.min_ordenes)
  if (new Set(thresholds).size !== thresholds.length) {
    return { error: 'Dos niveles no pueden pedir la misma cantidad de órdenes.' }
  }

  // Thresholds are unique, so park them out of the way before swapping values.
  for (const [i, tier] of parsed.data.entries()) {
    await supabase
      .from('niveles')
      .update({ min_ordenes: 1_000_000 + i })
      .eq('codigo', tier.codigo)
  }
  for (const { codigo, ...values } of parsed.data) {
    const { error } = await supabase.from('niveles').update(values).eq('codigo', codigo)
    if (error) {
      console.error('Error updating tier:', error)
      return { error: 'No se pudieron guardar los niveles.' }
    }
  }

  revalidatePath('/admin/dashboard', 'layout')
  return {}
}
