'use client'

import { useId, type ComponentProps } from 'react'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'

export function Field({
  label,
  ...props
}: { label: string } & ComponentProps<typeof Input>) {
  const id = useId()
  return (
    <div className='flex flex-col gap-2'>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} required {...props} />
    </div>
  )
}

export function CodeField(props: ComponentProps<typeof Input>) {
  return (
    <Field
      label='Código del correo'
      inputMode='numeric'
      autoComplete='one-time-code'
      pattern='[0-9]{6,10}'
      {...props}
    />
  )
}

export function FormError({ message }: { message: string }) {
  if (!message) return null
  return (
    <p
      role='alert'
      className='m-0 border-2 border-(--edge) bg-(--alert) px-4 py-2 text-sm font-semibold text-(--alert-on)'>
      {message}
    </p>
  )
}
