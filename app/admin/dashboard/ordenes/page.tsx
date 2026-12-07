import Link from 'next/link'
import { getOrders } from '@/features/orders/actions/orders'
import { OrderStatusTag } from '@/features/orders/components/OrderStatusTag'
import {
  money,
  ORDER_STATUSES,
  orderDate,
  orderNumber,
  STATUS_LABEL
} from '@/features/orders/status'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/shared/components/ui/table'

export default async function OrdersPage({
  searchParams
}: {
  searchParams: Promise<{ estado?: string }>
}) {
  const { estado } = await searchParams
  const orders = await getOrders(estado)

  const filters = [
    { label: 'Todas', value: undefined },
    ...ORDER_STATUSES.map((s) => ({ label: STATUS_LABEL[s], value: s }))
  ]

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
          Órdenes
        </h1>
        <Link
          href='/admin/dashboard/ordenes/nueva'
          className='nerv-btn nerv-btn--brand nerv-btn--sm'>
          Registrar orden
        </Link>
      </div>

      <div className='flex flex-wrap gap-2'>
        {filters.map((filter) => (
          <Link
            key={filter.label}
            href={
              filter.value
                ? `/admin/dashboard/ordenes?estado=${filter.value}`
                : '/admin/dashboard/ordenes'
            }
            className={`nerv-btn nerv-btn--sm ${estado === filter.value ? 'nerv-btn--brand' : ''}`}>
            {filter.label}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <p className='text-sm text-(--text-secondary)'>No hay órdenes.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Número</TableHead>
              <TableHead>Comprador</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className='text-right'>Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <Link
                    href={`/admin/dashboard/ordenes/${order.id}`}
                    className='font-semibold text-(--brand-ink)'>
                    {orderNumber(order.numero)}
                  </Link>
                </TableCell>
                <TableCell>{order.comprador_nombre}</TableCell>
                <TableCell>{orderDate(order.created_at)}</TableCell>
                <TableCell>
                  <OrderStatusTag estado={order.estado} />
                </TableCell>
                <TableCell className='text-right'>
                  {money(order.costo_total)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
