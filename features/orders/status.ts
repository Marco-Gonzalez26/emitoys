import type { OrderStatus } from '@/shared/types'

export const ORDER_STATUSES: OrderStatus[] = [
  'pendiente',
  'confirmada',
  'enviada',
  'entregada',
  'cancelada'
]

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  enviada: 'Enviada',
  entregada: 'Entregada',
  cancelada: 'Cancelada'
}

export const STATUS_TAG: Record<OrderStatus, string> = {
  pendiente: 'nerv-tag--alert',
  confirmada: 'nerv-tag--info',
  enviada: 'nerv-tag--info',
  entregada: 'nerv-tag--go',
  cancelada: 'nerv-tag--muted'
}

/** Mirrors the transitions enforced by cambiar_estado_orden(). */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pendiente: ['confirmada', 'cancelada'],
  confirmada: ['enviada', 'cancelada'],
  enviada: ['entregada', 'cancelada'],
  entregada: [],
  cancelada: []
}

export const orderNumber = (numero: number) =>
  `#${String(numero).padStart(6, '0')}`

export const money = (value: number) => `$${Number(value).toFixed(2)}`

export const orderDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Guayaquil'
  })
