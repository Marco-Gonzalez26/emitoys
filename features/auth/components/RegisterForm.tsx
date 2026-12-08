'use client'

import Link from 'next/link'
import { useState } from 'react'
import { register } from '../actions/auth'
import { Field, FormError } from './FormParts'
import { VerifyCodeForm } from './VerifyCodeForm'

export function RegisterForm() {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [needsCode, setNeedsCode] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = await register(nombre, email, password)

    if (result?.error) setError(result.error)
    if (result?.needsCode) setNeedsCode(true)
    if (result) setLoading(false)
  }

  if (needsCode) return <VerifyCodeForm email={email} />

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-4 w-full max-w-sm'>
      <Field
        label='Nombre'
        autoComplete='name'
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
      />
      <Field
        label='Correo'
        type='email'
        autoComplete='email'
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder='tu@correo.com'
      />
      <Field
        label='Contraseña (mínimo 8 caracteres)'
        type='password'
        autoComplete='new-password'
        minLength={8}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <FormError message={error} />
      <button
        type='submit'
        disabled={loading}
        className='nerv-btn nerv-btn--brand nerv-btn--block mt-2'>
        {loading ? 'Creando cuenta...' : 'Crear cuenta'}
      </button>
      <Link href='/iniciar-sesion' className='text-center text-xs font-semibold text-(--brand-ink)'>
        Ya tengo cuenta
      </Link>
    </form>
  )
}
