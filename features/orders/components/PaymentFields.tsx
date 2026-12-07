'use client'

import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { MODALITY_LABEL } from '@/shared/lib/format'
import type { Payment } from '@/shared/types'

const METHODS = ['Transferencia', 'Efectivo', 'Depósito', 'De Una', 'Tarjeta']

/** Seller and payment data, shared by the new order form and the order page. */
export function PaymentFields({
  value,
  onChange
}: {
  value: Payment
  onChange: (value: Payment) => void
}) {
  const set = (patch: Partial<Payment>) => onChange({ ...value, ...patch })

  return (
    <div className='grid gap-4 sm:grid-cols-2'>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='vendedor'>Vendedor</Label>
        <Input
          id='vendedor'
          value={value.vendedor}
          onChange={(e) => set({ vendedor: e.target.value })}
        />
      </div>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='modalidad'>Modalidad</Label>
        <select
          id='modalidad'
          value={value.modalidad}
          onChange={(e) => set({ modalidad: e.target.value as Payment['modalidad'] })}
          className='h-9 rounded-md border border-(--border) bg-(--bg) px-2 text-sm text-(--text-primary)'>
          {Object.entries(MODALITY_LABEL).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='metodo'>Método de pago</Label>
        <Input
          id='metodo'
          list='metodos-pago'
          placeholder='Ej. Transferencia'
          value={value.metodo_pago}
          onChange={(e) => set({ metodo_pago: e.target.value })}
        />
        <datalist id='metodos-pago'>
          {METHODS.map((method) => (
            <option key={method} value={method} />
          ))}
        </datalist>
      </div>
      <div className='flex flex-col gap-2'>
        <Label htmlFor='abonado'>Abonado ($)</Label>
        <Input
          id='abonado'
          type='number'
          min={0}
          step='0.01'
          value={value.abonado}
          onChange={(e) => set({ abonado: e.target.value })}
        />
      </div>
    </div>
  )
}
