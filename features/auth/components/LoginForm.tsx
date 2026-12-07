'use client'

import Link from 'next/link'
import { useState } from 'react'
import { login } from '../actions/auth'
import { Field, FormError } from './FormParts'
import { VerifyCodeForm } from './VerifyCodeForm'

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [needsCode, setNeedsCode] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await login(email, password)

    if (result?.error) setError(result.error)
    if (result?.needsCode) setNeedsCode(true)
    if (result) setLoading(false)
  }

  if (needsCode) return <VerifyCodeForm email={email} />

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-4 w-full max-w-sm'>
      <Field
        label='Correo'
        type='email'
        autoComplete='email'
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder='tu@correo.com'
      />
      <Field
        label='Contraseña'
        type='password'
        autoComplete='current-password'
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder='••••••••'
      />
      <FormError message={error} />
      <button
        type='submit'
        disabled={loading}
        className='nerv-btn nerv-btn--brand nerv-btn--block mt-2'>
        {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
      </button>
      <div className='flex justify-between gap-4 text-xs font-semibold'>
        <Link href='/registro' className='text-(--brand-ink)'>
          Crear cuenta
        </Link>
        <Link href='/recuperar' className='text-(--text-secondary)'>
          Olvidé mi contraseña
        </Link>
      </div>
    </form>
  )
}
