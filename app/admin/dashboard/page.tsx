import Link from 'next/link'
import { getKpis } from '@/features/admin/actions/dashboard'
import { BarList } from '@/features/admin/components/BarList'
import { SalesChart } from '@/features/admin/components/SalesChart'
import { getOrders } from '@/features/orders/actions/orders'
import { OrderStatusTag } from '@/features/orders/components/OrderStatusTag'
import { ORDER_STATUSES, orderNumber, STATUS_LABEL } from '@/features/orders/status'
import { PageHeader, Panel, tablePanel } from '@/shared/components/admin/AdminUI'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/shared/components/ui/table'
import { money, orderDate } from '@/shared/lib/format'

const monthName = (month: string, style: 'short' | 'long') =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('es-EC', { month: style })

const orders = '/admin/dashboard/ordenes'

function Stat({
  label,
  value,
  note,
  href
}: {
  label: string
  value: string
  note: string
  href: string
}) {
  return (
    <Link href={href} className='nerv-panel no-underline'>
      <div className='nerv-panel__inner flex flex-col gap-1 p-5'>
        <span className='text-xs font-semibold uppercase tracking-widest text-(--text-secondary)'>
          {label}
        </span>
        <span className='text-3xl font-extrabold tracking-tight text-(--text-primary)'>
          {value}
        </span>
        <span className='text-xs text-(--text-secondary)'>{note}</span>
      </div>
    </Link>
  )
}

export default async function DashboardPage() {
  const [kpis, allOrders] = await Promise.all([getKpis(), getOrders()])

  if (!kpis) {
    return (
      <p role='alert' className='text-sm text-(--text-secondary)'>
        No se pudieron cargar los indicadores.
      </p>
    )
  }

  const previous = kpis.meses.at(-2)?.total ?? 0
  const change = previous
    ? Math.round(((kpis.ventas_mes - previous) / previous) * 100)
    : null
  const open = allOrders.filter((o) => o.estado !== 'cancelada')
  const owed = open.filter((o) => o.costo_total > o.abonado)
  const pending = kpis.por_estado.pendiente ?? 0

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader title='Dashboard' description='Resumen de ventas y de lo que falta atender.'>
        <Link href={`${orders}/nueva`} className='nerv-btn nerv-btn--brand nerv-btn--sm'>
          Registrar orden
        </Link>
      </PageHeader>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <Stat
          label='Ventas del mes'
          value={money(kpis.ventas_mes)}
          note={
            change === null
              ? 'Sin ventas el mes anterior'
              : `${change >= 0 ? '▲' : '▼'} ${Math.abs(change)}% frente al mes anterior`
          }
          href={orders}
        />
        <Stat
          label='Órdenes del mes'
          value={String(kpis.ordenes_mes)}
          note={`Ticket promedio ${money(kpis.ticket_promedio)}`}
          href={orders}
        />
        <Stat
          label='Por cobrar'
          value={money(owed.reduce((sum, o) => sum + o.costo_total - o.abonado, 0))}
          note={`${owed.length} ${owed.length === 1 ? 'orden con saldo' : 'órdenes con saldo'}`}
          href={orders}
        />
        <Stat
          label='Pendientes'
          value={String(pending)}
          note='Órdenes sin confirmar'
          href={`${orders}?estado=pendiente`}
        />
      </div>

      <div className='grid gap-4 lg:grid-cols-3'>
        <Panel title='Ventas de los últimos 6 meses' className='lg:col-span-2'>
          <SalesChart
            data={kpis.meses.map((m) => ({
              label: `${monthName(m.mes, 'long')} ${m.mes.slice(0, 4)}`,
              short: monthName(m.mes, 'short'),
              value: m.total
            }))}
            format={(value) => money(value).replace(/\.00$/, '')}
          />
        </Panel>
        <BarList
          title='Órdenes por estado'
          rows={ORDER_STATUSES.map((s) => ({
            label: STATUS_LABEL[s],
            value: kpis.por_estado[s] ?? 0
          }))}
          empty='Todavía no hay órdenes.'
        />
      </div>

      <Panel title='Últimas órdenes' bodyClassName={tablePanel}>
        {allOrders.length === 0 ? (
          <p className='m-0 p-5 text-(--text-secondary)'>Todavía no hay órdenes.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Orden</TableHead>
                <TableHead>Comprador</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className='text-right'>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allOrders.slice(0, 5).map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <Link href={`${orders}/${order.id}`} className='font-semibold text-(--brand-ink)'>
                      {orderNumber(order.numero)}
                    </Link>
                  </TableCell>
                  <TableCell>{order.comprador_nombre}</TableCell>
                  <TableCell>{orderDate(order.created_at)}</TableCell>
                  <TableCell>
                    <OrderStatusTag estado={order.estado} />
                  </TableCell>
                  <TableCell className='text-right tabular-nums'>
                    {money(order.costo_total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <div className='grid items-start gap-4 lg:grid-cols-3'>
        <BarList
          title='Productos más vendidos'
          rows={kpis.top_productos.map((p) => ({ label: p.nombre, value: p.unidades }))}
          empty='Todavía no hay ventas confirmadas.'
        />
        <BarList
          title='Clientes por nivel'
          rows={kpis.clientes_por_nivel.map((n) => ({ label: n.nombre, value: n.clientes }))}
          empty='Todavía no hay clientes registrados.'
        />
        <Panel title='Poco stock' bodyClassName='gap-2'>
          {kpis.stock_bajo.length === 0 && (
            <p className='m-0 text-(--text-secondary)'>Todo tiene stock suficiente.</p>
          )}
          {kpis.stock_bajo.map((p) => (
            <div key={p.id} className='flex items-center justify-between gap-3'>
              <Link
                href={`/admin/dashboard/productos/${p.id}/editar`}
                title={p.nombre}
                className='truncate text-(--text-primary)'>
                {p.nombre}
              </Link>
              <span className={`nerv-tag ${p.stock === 0 ? 'nerv-tag--alert' : 'nerv-tag--muted'}`}>
                {p.stock}
              </span>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  )
}
