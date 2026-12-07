'use client'

import { useState } from 'react'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'
import type { Order, Payment } from '@/shared/types'
import { savePayment } from '../actions/orders'
import { money } from '../status'
import { PaymentFields } from './PaymentFields'

export function PaymentForm({ order }: { order: Order }) {
  const [payment, setPayment] = useState<Payment>({
    vendedor: order.vendedor ?? '',
    modalidad: order.modalidad,
    metodo_pago: order.metodo_pago ?? '',
    abonado: String(order.abonado)
  })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSaved(false)

    const data = new FormData(e.currentTarget)
    // Larger requests are rejected before reaching the action (see next.config.ts)
    if ((data.get('comprobante') as File).size > 3.5 * 1024 * 1024) {
      setError('La imagen del comprobante debe pesar menos de 3,5 MB.')
      return
    }
    setSaving(true)
    data.set('pago', JSON.stringify(payment))
    const result = await savePayment(order.id, data)

    setSaving(false)
    if (result.error) setError(result.error)
    else setSaved(true)
  }

  return (
    <NervPanel cut={14}>
      <NervHead label='Pago' />
      <form onSubmit={handleSubmit} className='flex flex-col gap-4 p-5'>
        <p className='m-0 text-sm font-semibold text-(--text-primary)'>
          Pendiente: {money(order.costo_total - order.abonado)}
        </p>
        <PaymentFields value={payment} onChange={setPayment} />
        <div className='flex flex-col gap-2'>
          <Label htmlFor='comprobante'>Comprobante de pago (imagen)</Label>
          <Input id='comprobante' name='comprobante' type='file' accept='image/*' />
          {order.comprobante_url && (
            <a
              href={order.comprobante_url}
              target='_blank'
              rel='noreferrer'
              className='text-xs font-semibold text-(--brand-ink)'>
              Ver el comprobante actual
            </a>
          )}
        </div>
        {error && (
          <p role='alert' className='m-0 text-sm font-semibold text-(--alert-ink)'>
            {error}
          </p>
        )}
        <div className='flex items-center gap-4'>
          <button type='submit' disabled={saving} className='nerv-btn nerv-btn--sm nerv-btn--brand'>
            {saving ? 'Guardando...' : 'Guardar pago'}
          </button>
          {saved && (
            <span role='status' className='text-sm text-(--signal-ink)'>
              Guardado.
            </span>
          )}
        </div>
      </form>
    </NervPanel>
  )
}
