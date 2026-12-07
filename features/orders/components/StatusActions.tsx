'use client'

import { useState, useTransition } from 'react'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import type { OrderStatus } from '@/shared/types'
import { changeOrderStatus } from '../actions/orders'
import { NEXT_STATUS, STATUS_LABEL } from '../status'

export function StatusActions({
  orderId,
  estado
}: {
  orderId: string
  estado: OrderStatus
}) {
  const [error, setError] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [pending, startTransition] = useTransition()

  const move = (next: OrderStatus) => {
    setError('')
    startTransition(async () => {
      const result = await changeOrderStatus(orderId, next)
      if (result.error) setError(result.error)
    })
  }

  if (NEXT_STATUS[estado].length === 0) return null

  return (
    <div className='flex flex-wrap items-center gap-3'>
      {NEXT_STATUS[estado].map((next) => (
        <button
          key={next}
          type='button'
          disabled={pending}
          onClick={() =>
            next === 'cancelada' ? setConfirmCancel(true) : move(next)
          }
          className={`nerv-btn nerv-btn--sm ${next === 'cancelada' ? '' : 'nerv-btn--brand'}`}>
          {next === 'cancelada' ? 'Cancelar orden' : `Marcar ${STATUS_LABEL[next]}`}
        </button>
      ))}
      {error && (
        <p role='alert' className='m-0 text-sm font-semibold text-(--alert-ink)'>
          {error}
        </p>
      )}
      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title='¿Cancelar la orden?'
        description='El stock vuelve al inventario y no se puede deshacer.'
        confirmLabel='Cancelar orden'
        cancelLabel='Volver'
        onConfirm={() => move('cancelada')}
      />
    </div>
  )
}
