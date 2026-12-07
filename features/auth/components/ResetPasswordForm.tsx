'use client'

import Link from 'next/link'
import { useState } from 'react'
import { requestPasswordReset, resetPassword } from '../actions/auth'
import { CodeField, Field, FormError } from './FormParts'

export function ResetPasswordForm() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = sent
      ? await resetPassword(email, code, password)
      : await requestPasswordReset(email)

    if (result?.error) setError(result.error)
    else if (!sent) setSent(true)
    if (result) setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-4 w-full max-w-sm'>
      <Field
        label='Correo'
        type='email'
        autoComplete='email'
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        readOnly={sent}
        placeholder='tu@correo.com'
      />
      {sent && (
        <>
          <p className='m-0 text-sm text-(--text-secondary)'>
            Si hay una cuenta con ese correo, te llegará un código.
          </p>
          <CodeField value={code} onChange={(e) => setCode(e.target.value)} />
          <Field
            label='Nueva contraseña (mínimo 8 caracteres)'
            type='password'
            autoComplete='new-password'
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </>
      )}
      <FormError message={error} />
      <button
        type='submit'
        disabled={loading}
        className='nerv-btn nerv-btn--brand nerv-btn--block mt-2'>
        {loading ? 'Un momento...' : sent ? 'Cambiar contraseña' : 'Enviar código'}
      </button>
      <Link href='/iniciar-sesion' className='text-center text-xs font-semibold text-(--brand-ink)'>
        Volver a iniciar sesión
      </Link>
    </form>
  )
}
