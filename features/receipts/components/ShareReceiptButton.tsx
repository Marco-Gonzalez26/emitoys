'use client'

import { buildReceiptShareUrl } from '@/shared/lib/whatsapp'
import { receiptNumber } from '@/shared/lib/format'

export function ShareReceiptButton({
  token,
  numero,
  telefono
}: {
  token: string
  numero: number
  telefono: string | null
}) {
  const share = () => {
    const link = `${window.location.origin}/nota/${token}`
    window.open(
      buildReceiptShareUrl(telefono, receiptNumber(numero), link),
      '_blank',
      'noopener'
    )
  }

  return (
    <button type='button' onClick={share} className='nerv-btn nerv-btn--go nerv-btn--sm'>
      Enviar por WhatsApp
    </button>
  )
}
