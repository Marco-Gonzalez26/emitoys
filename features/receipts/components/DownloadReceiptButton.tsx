'use client'

import { useState } from 'react'
import { downloadReceipt } from '../actions/receipts'

export function DownloadReceiptButton({ token }: { token: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleClick = async () => {
    setError('')
    setLoading(true)
    const result = await downloadReceipt(token)
    setLoading(false)

    if ('error' in result) {
      setError(result.error ?? '')
      return
    }

    const bytes = Uint8Array.from(atob(result.base64), (c) => c.charCodeAt(0))
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
    const link = document.createElement('a')
    link.href = url
    link.download = result.filename
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <button
        type='button'
        onClick={handleClick}
        disabled={loading}
        className='nerv-btn nerv-btn--brand nerv-btn--sm'>
        {loading ? 'Generando...' : 'Descargar PDF'}
      </button>
      {error && (
        <p role='alert' className='m-0 text-sm font-semibold text-(--alert-ink)'>
          {error}
        </p>
      )}
    </>
  )
}
