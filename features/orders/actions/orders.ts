'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/shared/lib/supabase/server'
import { verifyAdmin } from '@/shared/lib/auth'
import { COUNTED_STATUSES } from '@/shared/lib/tiers'
import type { Order, OrderStatus } from '@/shared/types'
import { ORDER_STATUSES } from '../status'

const DETAIL = '*, items:orden_items(*), historial:orden_historial(estado, created_at)'

const newOrderSchema = z.object({
  nombre: z.string().trim().min(1, 'Escribe el nombre del comprador.'),
  correo: z.union([z.literal(''), z.email('El correo no es válido.')]),
  telefono: z.string(),
  costoEnvio: z.number().min(0, 'El envío no puede ser negativo.'),
  notas: z.string(),
  items: z
    .array(
      z.object({
        producto_id: z.uuid('Elige un producto en cada línea.'),
        cantidad: z.number().int().positive('Cantidad no válida.'),
        precio_unidad: z.number().min(0, 'Precio no válido.')
      })
    )
    .min(1, 'Agrega al menos un producto.')
})

export type NewOrderInput = z.input<typeof newOrderSchema>

async function getSupabase() {
  return createClient(await cookies())
}

/** Errors raised by our SQL functions (P0001) are written for the user. */
function toMessage(error: { code?: string; message: string }) {
  if (error.code === 'P0001') return error.message
  console.error('Order error:', error)
  return 'No se pudo completar la operación.'
}

function sortHistory(order: Order) {
  order.historial?.sort((a, b) => a.created_at.localeCompare(b.created_at))
  return order
}

export async function getOrders(estado?: string): Promise<Order[]> {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return []

  let query = supabase
    .from('ordenes')
    .select('*')
    .order('created_at', { ascending: false })

  if (ORDER_STATUSES.includes(estado as OrderStatus)) {
    query = query.eq('estado', estado!)
  }

  const { data, error } = await query
  if (error) throw new Error(toMessage(error))
  return data as Order[]
}

export async function getOrder(id: string): Promise<Order | null> {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return null

  const { data } = await supabase
    .from('ordenes')
    .select(DETAIL)
    .eq('id', id)
    .maybeSingle()

  return data ? sortHistory(data as Order) : null
}

export async function getMyOrders(): Promise<Order[]> {
  const supabase = await getSupabase()
  const { data: auth } = await supabase.auth.getClaims()
  if (!auth?.claims) return []

  // Filtered explicitly: RLS lets an admin read every order.
  const { data, error } = await supabase
    .from('ordenes')
    .select('*')
    .eq('cliente_id', auth.claims.sub)
    .order('created_at', { ascending: false })

  if (error) throw new Error(toMessage(error))
  return data as Order[]
}

export async function getMyOrder(id: string): Promise<Order | null> {
  const supabase = await getSupabase()
  const { data: auth } = await supabase.auth.getClaims()
  if (!auth?.claims) return null

  const { data } = await supabase
    .from('ordenes')
    .select(DETAIL)
    .eq('id', id)
    .eq('cliente_id', auth.claims.sub)
    .maybeSingle()

  return data ? sortHistory(data as Order) : null
}

export type ProductOption = {
  id: string
  nombre: string
  precio: number
  stock: number
}

export async function getProductOptions(): Promise<ProductOption[]> {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return []

  const { data, error } = await supabase
    .from('productos')
    .select('id, nombre, precio, precio_oferta, stock')
    .gt('stock', 0)
    .order('nombre')

  if (error) throw new Error(toMessage(error))
  return data.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    precio: p.precio_oferta ?? p.precio,
    stock: p.stock
  }))
}

export type KnownCustomer = {
  nombre: string
  correo: string | null
  telefono: string | null
  tiene_cuenta: boolean
  /** Orders that count toward the customer's level */
  ordenes: number
}

export async function getKnownCustomers(): Promise<KnownCustomer[]> {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return []

  // Only used to prefill the form: a failure must not block registering a sale.
  const [{ data, error }, { data: counted }] = await Promise.all([
    supabase.rpc('clientes_para_orden'),
    supabase
      .from('ordenes')
      .select('comprador_correo')
      .in('estado', COUNTED_STATUSES)
      .not('comprador_correo', 'is', null)
  ])
  if (error) {
    console.error('Error fetching customers:', error)
    return []
  }
  return (data as Omit<KnownCustomer, 'ordenes'>[]).map((c) => ({
    ...c,
    ordenes: counted?.filter((o) => o.comprador_correo === c.correo).length ?? 0
  }))
}

export async function createOrder(input: NewOrderInput) {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }

  const parsed = newOrderSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const order = parsed.data

  const { data, error } = await supabase.rpc('crear_orden', {
    p_nombre: order.nombre,
    p_correo: order.correo,
    p_telefono: order.telefono,
    p_items: order.items,
    p_costo_envio: order.costoEnvio,
    p_notas: order.notas
  })

  if (error) return { error: toMessage(error) }

  revalidatePath('/admin/dashboard', 'layout')
  redirect(`/admin/dashboard/ordenes/${data}`)
}

export async function changeOrderStatus(id: string, estado: OrderStatus) {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }

  const { error } = await supabase.rpc('cambiar_estado_orden', {
    p_orden: id,
    p_estado: estado
  })

  if (error) return { error: toMessage(error) }

  revalidatePath('/admin/dashboard', 'layout')
  return {}
}
