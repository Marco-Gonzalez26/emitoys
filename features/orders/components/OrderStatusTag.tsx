import type { OrderStatus } from '@/shared/types'
import { STATUS_LABEL, STATUS_TAG } from '../status'

export function OrderStatusTag({ estado }: { estado: OrderStatus }) {
  return (
    <span className={`nerv-tag ${STATUS_TAG[estado]}`}>
      {STATUS_LABEL[estado]}
    </span>
  )
}
