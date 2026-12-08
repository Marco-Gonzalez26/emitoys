'use client'

import { useState } from 'react'
import { Panel } from '@/shared/components/admin/AdminUI'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import type { Tier } from '@/shared/types'
import { updateTiers } from '../actions/tiers'

export function TiersForm({ tiers }: { tiers: Tier[] }) {
  const [form, setForm] = useState(
    tiers.map((t) => ({ ...t, min: String(t.min_ordenes) }))
  )
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const change = (codigo: string, patch: Partial<(typeof form)[number]>) => {
    setSaved(false)
    setForm(form.map((t) => (t.codigo === codigo ? { ...t, ...patch } : t)))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    const result = await updateTiers(
      form.map(({ min, ...t }) => ({ ...t, min_ordenes: Number(min) }))
    )
    setSaving(false)
    if (result.error) setError(result.error)
    else setSaved(true)
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-6'>
      <div className='grid items-start gap-4 lg:grid-cols-3'>
      {form.map((tier) => (
        <Panel key={tier.codigo} title={tier.nombre || 'Nivel'}>
          <div className='flex flex-col gap-3'>
            <div className='flex flex-col gap-2'>
              <Label htmlFor={`nombre-${tier.codigo}`}>Nombre del nivel</Label>
              <Input
                id={`nombre-${tier.codigo}`}
                required
                value={tier.nombre}
                onChange={(e) => change(tier.codigo, { nombre: e.target.value })}
              />
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor={`min-${tier.codigo}`}>Órdenes necesarias</Label>
              <Input
                id={`min-${tier.codigo}`}
                type='number'
                min={0}
                required
                value={tier.min}
                onChange={(e) => change(tier.codigo, { min: e.target.value })}
              />
            </div>
          </div>
          <div className='flex flex-col gap-2'>
            <Label htmlFor={`beneficios-${tier.codigo}`}>
              Beneficios (los ve el cliente)
            </Label>
            <Textarea
              id={`beneficios-${tier.codigo}`}
              placeholder='Ej. Prioridad en preventas'
              value={tier.beneficios}
              onChange={(e) => change(tier.codigo, { beneficios: e.target.value })}
            />
          </div>
        </Panel>
      ))}
      </div>

      {error && (
        <p role='alert' className='m-0 text-sm font-semibold text-(--alert-ink)'>
          {error}
        </p>
      )}
      <div className='flex items-center gap-4'>
        <button type='submit' disabled={saving} className='nerv-btn nerv-btn--brand'>
          {saving ? 'Guardando...' : 'Guardar niveles'}
        </button>
        {saved && (
          <span role='status' className='text-sm text-(--signal-ink)'>
            Guardado.
          </span>
        )}
      </div>
    </form>
  )
}
