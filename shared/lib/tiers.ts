import type { OrderStatus, Tier } from '@/shared/types'

/** An order counts toward the customer's level from the moment it is confirmed. */
export const COUNTED_STATUSES: OrderStatus[] = [
  'confirmada',
  'enviada',
  'entregada'
]

export function tierFor(orders: number, tiers: Tier[]) {
  const sorted = [...tiers].sort((a, b) => a.min_ordenes - b.min_ordenes)
  return {
    current: sorted.filter((t) => orders >= t.min_ordenes).at(-1) ?? null,
    next: sorted.find((t) => orders < t.min_ordenes) ?? null
  }
}
