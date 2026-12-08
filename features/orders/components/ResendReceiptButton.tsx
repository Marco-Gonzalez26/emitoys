'use client'

import { useState, useTransition } from 'react'
import { resendReceipt } from '../actions/orders'

export function ResendReceiptButton({ orderId }: { orderId: string }) {
  const [result, setResult] = useState<{ error?: string } | null>(null)
  const [pending, startTransition] = useTransition()

  const send = () => {
    setResult(null)
    startTransition(async () => setResult(await resendReceipt(orderId)))
  }

  return (
    <>
      <button type='button' onClick={send} disabled={pending} className='nerv-btn nerv-btn--sm'>
        {pending ? 'Enviando...' : 'Enviar por correo'}
      </button>
      {result && (
        <span
          role='status'
          className={`text-sm ${result.error ? 'font-semibold text-(--alert-ink)' : 'text-(--signal-ink)'}`}>
          {result.error ?? 'Correo enviado.'}
        </span>
      )}
    </>
  )
}
