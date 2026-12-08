'use server'

import { cookies } from 'next/headers'
import { createClient } from '@/shared/lib/supabase/server'
import { verifyAdmin } from '@/shared/lib/auth'
import type { OrderStatus } from '@/shared/types'

export type Kpis = {
  ventas_mes: number
  ordenes_mes: number
  ticket_promedio: number
  por_estado: Partial<Record<OrderStatus, number>>
  meses: { mes: string; total: number }[]
  top_productos: { nombre: string; unidades: number }[]
  stock_bajo: { id: string; nombre: string; stock: number }[]
  clientes_por_nivel: { nombre: string; clientes: number }[]
}

export async function getKpis(): Promise<Kpis | null> {
  const supabase = createClient(await cookies())
  if (!(await verifyAdmin(supabase))) return null

  const { data, error } = await supabase.rpc('kpis_dashboard')
  if (error) {
    console.error('Error fetching KPIs:', error)
    return null
  }
  return data as Kpis
}
