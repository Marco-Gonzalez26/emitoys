'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/shared/lib/supabase/server'
import { verifyAdmin } from '@/shared/lib/auth'
import { uploadToCloudinary } from '@/shared/lib/cloudinary'
import { isMailConfigured } from '@/shared/lib/mail'
import { COUNTED_STATUSES } from '@/shared/lib/tiers'
import type { Order, OrderStatus } from '@/shared/types'
import { notifyLevelUp, notifyOrder } from '../lib/notify'
import { ORDER_STATUSES } from '../status'

const DETAIL = '*, items:orden_items(*), historial:orden_historial(estado, created_at)'

const paymentSchema = z.object({
  vendedor: z.string(),
  modalidad: z.enum(['inmediata', 'preventa']),
  metodo_pago: z.string(),
  abonado: z.coerce.number().min(0, 'El abono no puede ser negativo.')
})

const newOrderSchema = z.object({
  pago: paymentSchema,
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

async function writePayment(
  supabase: Awaited<ReturnType<typeof getSupabase>>,
  orderId: string,
  payment: z.output<typeof paymentSchema>,
  proofUrl: string | null
) {
  const { error } = await supabase.rpc('guardar_pago', {
    p_orden: orderId,
    p_vendedor: payment.vendedor,
    p_modalidad: payment.modalidad,
    p_metodo: payment.metodo_pago,
    p_abonado: payment.abonado,
    p_comprobante: proofUrl
  })
  return error ? { error: toMessage(error) } : {}
}

export async function savePayment(orderId: string, form: FormData) {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }

  const parsed = paymentSchema.safeParse(JSON.parse(String(form.get('pago'))))
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  let proofUrl: string | null = null
  const file = form.get('comprobante')
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith('image/')) {
      return { error: 'El comprobante debe ser una imagen.' }
    }
    try {
      const buffer = Buffer.from(await file.arrayBuffer())
      proofUrl = (await uploadToCloudinary(buffer, 'emitoys/comprobantes')).secure_url
    } catch (err) {
      console.error('Cloudinary upload error:', err)
      return { error: 'No se pudo subir el comprobante.' }
    }
  }

  const result = await writePayment(supabase, orderId, parsed.data, proofUrl)
  if (!result.error) revalidatePath('/admin/dashboard', 'layout')
  return result
}

export async function createOrder(input: NewOrderInput) {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }

  const parsed = newOrderSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const order = parsed.data

  // Checked here so the order is never created with a payment that will be rejected.
  const total =
    order.items.reduce((sum, i) => sum + i.cantidad * i.precio_unidad, 0) +
    order.costoEnvio
  if (order.pago.abonado > total + 0.001) {
    return { error: 'El abono no puede superar el total.' }
  }

  const { data, error } = await supabase.rpc('crear_orden', {
    p_nombre: order.nombre,
    p_correo: order.correo,
    p_telefono: order.telefono,
    p_items: order.items,
    p_costo_envio: order.costoEnvio,
    p_notas: order.notas
  })

  if (error) return { error: toMessage(error) }

  // The order already exists: a failure here can be fixed on the order page.
  const payment = await writePayment(supabase, data, order.pago, null)
  if (payment.error) console.error('Order saved without payment:', payment.error)

  // Sent once the response is out, so a slow mail server never holds the form
  after(() => notifyOrder(supabase, data, 'registrada'))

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

  after(async () => {
    await notifyOrder(supabase, id, estado)
    // 'confirmada' is the moment an order starts counting toward the level
    if (estado === 'confirmada') await notifyLevelUp(supabase, id)
  })

  revalidatePath('/admin/dashboard', 'layout')
  return {}
}

export async function resendReceipt(id: string) {
  const supabase = await getSupabase()
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }
  if (!isMailConfigured()) return { error: 'Falta configurar el correo (SMTP).' }

  const sent = await notifyOrder(supabase, id, 'registrada')
  return sent ? {} : { error: 'No se pudo enviar el correo.' }
}
