import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser, logout } from '@/features/auth/actions/auth'
import { getMyOrders } from '@/features/orders/actions/orders'
import { OrderStatusTag } from '@/features/orders/components/OrderStatusTag'
import { money, orderDate, orderNumber } from '@/features/orders/status'
import { PushToggle } from '@/features/notifications/components/PushToggle'
import { getTiers } from '@/features/tiers/actions/tiers'
import { TierCard } from '@/features/tiers/components/TierCard'
import { COUNTED_STATUSES } from '@/shared/lib/tiers'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'

export default async function ProfilePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/iniciar-sesion')

  const [orders, tiers] = await Promise.all([getMyOrders(), getTiers()])
  const counted = orders.filter((o) => COUNTED_STATUSES.includes(o.estado)).length

  return (
    <div className='mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10'>
      <NervPanel cut={18}>
        <NervHead label='Mi cuenta' />
        <div className='flex flex-col items-start gap-4 p-6'>
          <div>
            <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
              {user.nombre || 'Hola'}
            </h1>
            <p className='m-0 text-sm text-(--text-secondary)'>{user.email}</p>
          </div>
          <PushToggle />
          <form action={logout}>
            <button type='submit' className='nerv-btn nerv-btn--sm'>
              Cerrar sesión
            </button>
          </form>
        </div>
      </NervPanel>

      <TierCard orders={counted} tiers={tiers} />

      <NervPanel cut={18}>
        <NervHead label='Mis órdenes' />
        {orders.length === 0 ? (
          <p className='m-0 p-6 text-sm text-(--text-secondary)'>
            Todavía no tienes órdenes.
          </p>
        ) : (
          <ul className='m-0 flex list-none flex-col p-0'>
            {orders.map((order) => (
              <li key={order.id} className='border-b border-(--border) last:border-b-0'>
                <Link
                  href={`/perfil/ordenes/${order.id}`}
                  className='flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm text-(--text-primary) no-underline transition-colors duration-200 hover:bg-(--surface-2)'>
                  <span className='font-semibold'>{orderNumber(order.numero)}</span>
                  <span className='text-(--text-secondary)'>
                    {orderDate(order.created_at)}
                  </span>
                  <OrderStatusTag estado={order.estado} />
                  <span className='font-semibold'>{money(order.costo_total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </NervPanel>
    </div>
  )
}
