import {
  getKnownCustomers,
  getProductOptions
} from '@/features/orders/actions/orders'
import { getCurrentUser } from '@/features/auth/actions/auth'
import { getTiers } from '@/features/tiers/actions/tiers'
import { PageHeader } from '@/shared/components/admin/AdminUI'
import { OrderForm } from '@/features/orders/components/OrderForm'

export default async function NewOrderPage() {
  const [products, customers, tiers, user] = await Promise.all([
    getProductOptions(),
    getKnownCustomers(),
    getTiers(),
    getCurrentUser()
  ])

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Registrar orden'
        description='Anota una venta cerrada por WhatsApp.'
        back={{ href: '/admin/dashboard/ordenes', label: 'Órdenes' }}
      />
      <OrderForm products={products} customers={customers} tiers={tiers}
        seller={user?.nombre ?? ''}
      />
    </div>
  )
}
