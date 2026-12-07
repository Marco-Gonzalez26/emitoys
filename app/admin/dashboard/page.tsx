import Link from 'next/link'
import { getKpis } from '@/features/admin/actions/dashboard'
import { BarList } from '@/features/admin/components/BarList'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'
import { money } from '@/shared/lib/format'

const monthLabel = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('es-EC', {
    month: 'long',
    year: 'numeric'
  })

function Stat({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <Link href={href} className='nerv-panel no-underline'>
      <div className='nerv-panel__inner flex flex-col gap-2 p-5'>
        <span className='text-xs font-semibold uppercase tracking-widest text-(--text-secondary)'>
          {label}
        </span>
        <span className='text-3xl font-extrabold text-(--text-primary)'>{value}</span>
      </div>
    </Link>
  )
}

export default async function DashboardPage() {
  const kpis = await getKpis()

  if (!kpis) {
    return (
      <p role='alert' className='text-sm text-(--text-secondary)'>
        No se pudieron cargar los indicadores.
      </p>
    )
  }

  const orders = '/admin/dashboard/ordenes'

  return (
    <div className='flex flex-col gap-6'>
      <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
        Dashboard
      </h1>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <Stat label='Ventas del mes' value={money(kpis.ventas_mes)} href={orders} />
        <Stat label='Órdenes del mes' value={String(kpis.ordenes_mes)} href={orders} />
        <Stat label='Ticket promedio' value={money(kpis.ticket_promedio)} href={orders} />
        <Stat
          label='Pendientes'
          value={String(kpis.por_estado.pendiente ?? 0)}
          href={`${orders}?estado=pendiente`}
        />
      </div>

      <div className='grid items-start gap-4 lg:grid-cols-2'>
        <BarList
          title='Ventas por mes'
          rows={kpis.meses.map((m) => ({ label: monthLabel(m.mes), value: m.total }))}
          format={money}
          empty='Todavía no hay ventas confirmadas.'
        />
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
        <NervPanel cut={14}>
          <NervHead label='Poco stock' />
          <ul className='m-0 flex list-none flex-col gap-2 p-5 text-sm'>
            {kpis.stock_bajo.length === 0 && (
              <li className='text-(--text-secondary)'>Todo tiene stock suficiente.</li>
            )}
            {kpis.stock_bajo.map((p) => (
              <li key={p.id} className='flex justify-between gap-4'>
                <Link
                  href={`/admin/dashboard/productos/${p.id}/editar`}
                  className='truncate text-(--text-primary)'>
                  {p.nombre}
                </Link>
                <span className='font-semibold text-(--text-primary)'>{p.stock}</span>
              </li>
            ))}
          </ul>
        </NervPanel>
      </div>
    </div>
  )
}
