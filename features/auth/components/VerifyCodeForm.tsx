'use client'

import { useState } from 'react'
import { resendSignupCode, verifySignupCode } from '../actions/auth'
import { CodeField, FormError } from './FormParts'

export function VerifyCodeForm({ email }: { email: string }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await verifySignupCode(email, code)

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setError('')
    setNotice('')
    const result = await resendSignupCode(email)
    if (result.error) setError(result.error)
    else setNotice('Código reenviado.')
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-4 w-full max-w-sm'>
      <p className='m-0 text-sm text-(--text-secondary)'>
        Enviamos un código a <strong>{email}</strong>. Escríbelo para activar tu
        cuenta.
      </p>
      <CodeField value={code} onChange={(e) => setCode(e.target.value)} />
      <FormError message={error} />
      {notice && (
        <p role='status' className='m-0 text-sm text-(--signal-ink)'>
          {notice}
        </p>
      )}
      <button
        type='submit'
        disabled={loading}
        className='nerv-btn nerv-btn--brand nerv-btn--block mt-2'>
        {loading ? 'Verificando...' : 'Activar cuenta'}
      </button>
      <button type='button' onClick={handleResend} className='nerv-btn nerv-btn--block'>
        Reenviar código
      </button>
    </form>
  )
}
