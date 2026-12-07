import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getReceipt } from '@/features/receipts/actions/receipts'
import { DownloadReceiptButton } from '@/features/receipts/components/DownloadReceiptButton'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'
import { money, orderDate, receiptNumber } from '@/shared/lib/format'

export const metadata: Metadata = {
  title: 'Nota de venta',
  robots: { index: false, follow: false }
}

export default async function ReceiptPage({
  params
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const receipt = await getReceipt(token)
  if (!receipt) notFound()

  return (
    <div className='mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10'>
      <NervPanel cut={18}>
        <NervHead label={`Nota de venta ${receiptNumber(receipt.numero)}`} />
        <div className='flex flex-col gap-3 p-6 text-sm text-(--text-primary)'>
          <div>
            <p className='m-0 text-xl font-extrabold tracking-tight'>
              {receipt.negocio.nombre}
            </p>
            <p className='m-0 text-(--text-secondary)'>
              {orderDate(receipt.fecha)} · {receipt.comprador}
            </p>
          </div>

          {receipt.estado === 'cancelada' && (
            <span className='nerv-tag nerv-tag--alert self-start'>Anulada</span>
          )}

          {receipt.items.map((item, i) => (
            <div key={i} className='flex justify-between gap-4'>
              <span>
                {item.cantidad} × {item.nombre}
              </span>
              <span>{money(item.precio * item.cantidad)}</span>
            </div>
          ))}
          <div className='flex justify-between border-t border-(--border) pt-3 text-(--text-secondary)'>
            <span>Envío</span>
            <span>{money(receipt.envio)}</span>
          </div>
          <div className='flex justify-between text-base font-extrabold'>
            <span>Total</span>
            <span>{money(receipt.total)}</span>
          </div>
          <div className='flex justify-between text-(--text-secondary)'>
            <span>Abonado</span>
            <span>{money(receipt.abonado)}</span>
          </div>
          <div className='flex justify-between font-semibold'>
            <span>Pendiente</span>
            <span>{money(receipt.total - receipt.abonado)}</span>
          </div>
          <p className='m-0 text-xs text-(--text-secondary)'>
            Comprobante interno. Documento sin validez tributaria.
          </p>
        </div>
      </NervPanel>

      <div className='flex flex-wrap items-center gap-3'>
        <DownloadReceiptButton token={token} />
        <Link href='/' className='text-xs font-semibold text-(--brand-ink)'>
          Ir a la tienda
        </Link>
      </div>
    </div>
  )
}
