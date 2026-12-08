import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getMyOrder } from '@/features/orders/actions/orders'
import { OrderDetail } from '@/features/orders/components/OrderDetail'

export default async function MyOrderPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const order = await getMyOrder(id)
  if (!order) notFound()

  return (
    <div className='mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10'>
      <Link href='/perfil' className='text-xs font-semibold text-(--brand-ink)'>
        ← Volver a mi cuenta
      </Link>
      <OrderDetail order={order} />
      <Link
        href={`/nota/${order.token_publico}`}
        className='nerv-btn nerv-btn--brand nerv-btn--sm self-start'>
        Ver nota de venta
      </Link>
    </div>
  )
}
