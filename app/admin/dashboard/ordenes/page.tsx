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
import { PageHeader, Panel, tablePanel } from '@/shared/components/admin/AdminUI'
import { Input } from '@/shared/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/shared/components/ui/table'

const BASE = '/admin/dashboard/ordenes'

export default async function OrdersPage({
  searchParams
}: {
  searchParams: Promise<{ estado?: string; q?: string }>
}) {
  const { estado, q = '' } = await searchParams
  const all = await getOrders()

  const text = q.trim().toLowerCase()
  const orders = all.filter(
    (o) =>
      (!estado || o.estado === estado) &&
      (!text ||
        [o.comprador_nombre, o.comprador_correo, o.comprador_telefono, orderNumber(o.numero)]
          .some((value) => value?.toLowerCase().includes(text)))
  )

  const filters = [
    { label: 'Todas', value: undefined, count: all.length },
    ...ORDER_STATUSES.map((s) => ({
      label: STATUS_LABEL[s],
      value: s,
      count: all.filter((o) => o.estado === s).length
    }))
  ]

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader title='Órdenes' description='Ventas registradas y su avance.'>
        <Link href={`${BASE}/nueva`} className='nerv-btn nerv-btn--brand nerv-btn--sm'>
          Registrar orden
        </Link>
      </PageHeader>

      <div className='flex flex-wrap items-center justify-between gap-4'>
        <nav aria-label='Filtrar por estado' className='flex flex-wrap gap-2'>
          {filters.map((filter) => (
            <Link
              key={filter.label}
              href={filter.value ? `${BASE}?estado=${filter.value}` : BASE}
              aria-current={estado === filter.value ? 'page' : undefined}
              className={`nerv-btn nerv-btn--sm ${estado === filter.value ? 'nerv-btn--brand' : ''}`}>
              {filter.label} ({filter.count})
            </Link>
          ))}
        </nav>
        <form action={BASE} role='search' className='flex gap-2'>
          {estado && <input type='hidden' name='estado' value={estado} />}
          <Input
            name='q'
            type='search'
            defaultValue={q}
            aria-label='Buscar órdenes'
            placeholder='Nombre, correo o número'
            className='w-60'
          />
          <button type='submit' className='nerv-btn nerv-btn--sm'>
            Buscar
          </button>
        </form>
      </div>

      <Panel bodyClassName={tablePanel}>
        {orders.length === 0 ? (
          <p className='m-0 p-8 text-center text-(--text-secondary)'>
            {all.length === 0 ? 'Todavía no hay órdenes.' : 'Ninguna orden coincide.'}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Orden</TableHead>
                <TableHead>Comprador</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className='text-right'>Saldo</TableHead>
                <TableHead className='text-right'>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const balance = order.estado === 'cancelada' ? 0 : order.costo_total - order.abonado
                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link href={`${BASE}/${order.id}`} className='font-semibold text-(--brand-ink)'>
                        {orderNumber(order.numero)}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className='block font-semibold'>{order.comprador_nombre}</span>
                      <span className='block text-xs text-(--text-secondary)'>
                        {order.comprador_correo || order.comprador_telefono || 'Sin contacto'}
                      </span>
                    </TableCell>
                    <TableCell>{orderDate(order.created_at)}</TableCell>
                    <TableCell>
                      <OrderStatusTag estado={order.estado} />
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {balance > 0 ? (
                        <span className='font-semibold text-(--alert-ink)'>{money(balance)}</span>
                      ) : (
                        <span className='text-(--text-secondary)'>—</span>
                      )}
                    </TableCell>
                    <TableCell className='text-right font-semibold tabular-nums'>
                      {money(order.costo_total)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Panel>
    </div>
  )
}
