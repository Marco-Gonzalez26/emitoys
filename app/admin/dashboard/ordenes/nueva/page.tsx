import {
  getKnownCustomers,
  getProductOptions
} from '@/features/orders/actions/orders'
import { getCurrentUser } from '@/features/auth/actions/auth'
import { getTiers } from '@/features/tiers/actions/tiers'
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
      <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
        Registrar orden
      </h1>
      <OrderForm products={products} customers={customers} tiers={tiers}
        seller={user?.nombre ?? ''}
      />
    </div>
  )
}
