import type { Order } from '@/shared/types'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'
import { money, orderDate, orderNumber, STATUS_LABEL } from '../status'
import { OrderStatusTag } from './OrderStatusTag'

export function OrderDetail({ order }: { order: Order }) {
  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-wrap items-center gap-3'>
        <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
          Orden {orderNumber(order.numero)}
        </h1>
        <OrderStatusTag estado={order.estado} />
        <span className='text-sm text-(--text-secondary)'>
          {orderDate(order.created_at)}
        </span>
      </div>

      <NervPanel cut={14}>
        <NervHead label='Productos' />
        <div className='flex flex-col gap-3 p-5 text-sm text-(--text-primary)'>
          {order.items?.map((item) => (
            <div key={item.id} className='flex justify-between gap-4'>
              <span>
                {item.cantidad} × {item.nombre_producto}
                <span className='text-(--text-secondary)'>
                  {' '}
                  ({money(item.precio_unidad)} c/u)
                </span>
              </span>
              <span>{money(item.cantidad * item.precio_unidad)}</span>
            </div>
          ))}
          <div className='flex justify-between border-t border-(--border) pt-3 text-(--text-secondary)'>
            <span>Subtotal</span>
            <span>{money(order.costo_subtotal)}</span>
          </div>
          <div className='flex justify-between text-(--text-secondary)'>
            <span>Envío</span>
            <span>{money(order.costo_envio)}</span>
          </div>
          <div className='flex justify-between text-base font-extrabold'>
            <span>Total</span>
            <span>{money(order.costo_total)}</span>
          </div>
          <div className='flex justify-between text-(--text-secondary)'>
            <span>Abonado</span>
            <span>{money(order.abonado)}</span>
          </div>
          <div className='flex justify-between font-semibold'>
            <span>Pendiente</span>
            <span>{money(order.costo_total - order.abonado)}</span>
          </div>
        </div>
      </NervPanel>

      <NervPanel cut={14}>
        <NervHead label='Seguimiento' />
        <ol className='m-0 flex list-none flex-col gap-2 p-5 text-sm text-(--text-primary)'>
          {order.historial?.map((event) => (
            <li key={event.estado} className='flex justify-between gap-4'>
              <span className='font-semibold'>{STATUS_LABEL[event.estado]}</span>
              <span className='text-(--text-secondary)'>
                {orderDate(event.created_at)}
              </span>
            </li>
          ))}
        </ol>
      </NervPanel>
    </div>
  )
}
