import { notFound } from 'next/navigation'
import { countCustomerOrders, getTiers } from '@/features/tiers/actions/tiers'
import { tierFor } from '@/shared/lib/tiers'
import { getOrder } from '@/features/orders/actions/orders'
import { DownloadReceiptButton } from '@/features/receipts/components/DownloadReceiptButton'
import { ShareReceiptButton } from '@/features/receipts/components/ShareReceiptButton'
import { ResendReceiptButton } from '@/features/orders/components/ResendReceiptButton'
import { PaymentForm } from '@/features/orders/components/PaymentForm'
import { OrderDetail } from '@/features/orders/components/OrderDetail'
import { StatusActions } from '@/features/orders/components/StatusActions'

export default async function AdminOrderPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const order = await getOrder(id)
  if (!order) notFound()

  const tier = order.cliente_id
    ? tierFor(await countCustomerOrders(order.cliente_id), await getTiers()).current
    : null

  return (
    <div className='flex max-w-3xl flex-col gap-6'>
      <StatusActions orderId={order.id} estado={order.estado} />
      <OrderDetail order={order} />
      <div className='flex flex-wrap items-center gap-3'>
        <DownloadReceiptButton token={order.token_publico} />
        <ShareReceiptButton
          token={order.token_publico}
          numero={order.numero}
          telefono={order.comprador_telefono}
        />
        {order.comprador_correo && <ResendReceiptButton orderId={order.id} />}
      </div>
      <PaymentForm order={order} />
      <div className='text-sm text-(--text-primary)'>
        <p className='m-0 font-semibold'>{order.comprador_nombre}</p>
        <p className='m-0 text-(--text-secondary)'>
          {[order.comprador_correo, order.comprador_telefono]
            .filter(Boolean)
            .join(' · ') || 'Sin datos de contacto'}
        </p>
        <p className='m-0 text-(--text-secondary)'>
          {order.cliente_id ? 'Tiene cuenta en la web' : 'Sin cuenta'}
        </p>
        {tier && (
          <p className='mt-2 mb-0'>
            <span className='nerv-tag nerv-tag--alert'>{tier.nombre}</span>{' '}
            {tier.beneficios}
          </p>
        )}
        {order.notas && <p className='mt-2 mb-0'>{order.notas}</p>}
      </div>
    </div>
  )
}
