import { getProductOptions } from '@/features/orders/actions/orders'
import { OrderForm } from '@/features/orders/components/OrderForm'

export default async function NewOrderPage() {
  const products = await getProductOptions()

  return (
    <div className='flex flex-col gap-6'>
      <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
        Registrar orden
      </h1>
      <OrderForm products={products} />
    </div>
  )
}
