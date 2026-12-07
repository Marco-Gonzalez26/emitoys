'use client'

import { useState } from 'react'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { createOrder, type ProductOption } from '../actions/orders'
import { money } from '../status'

type Line = {
  key: number
  producto_id: string
  cantidad: string
  precio: string
}

const emptyLine = (key: number): Line => ({
  key,
  producto_id: '',
  cantidad: '1',
  precio: ''
})

export function OrderForm({ products }: { products: ProductOption[] }) {
  const [buyer, setBuyer] = useState({ nombre: '', correo: '', telefono: '' })
  const [lines, setLines] = useState<Line[]>([emptyLine(0)])
  const [shipping, setShipping] = useState('0')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const total =
    lines.reduce((sum, l) => sum + Number(l.cantidad) * Number(l.precio), 0) +
    Number(shipping)

  const updateLine = (key: number, patch: Partial<Line>) =>
    setLines((current) =>
      current.map((l) => (l.key === key ? { ...l, ...patch } : l))
    )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // On success the action redirects to the new order.
    const result = await createOrder({
      ...buyer,
      correo: buyer.correo.trim(),
      costoEnvio: Number(shipping),
      notas: notes,
      items: lines.map((l) => ({
        producto_id: l.producto_id,
        cantidad: Number(l.cantidad),
        precio_unidad: Number(l.precio)
      }))
    })

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  const buyerField = (
    name: keyof typeof buyer,
    label: string,
    type = 'text'
  ) => (
    <div className='flex flex-col gap-2'>
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={type}
        required={name === 'nombre'}
        value={buyer[name]}
        onChange={(e) => setBuyer({ ...buyer, [name]: e.target.value })}
      />
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className='flex max-w-3xl flex-col gap-6'>
      <div className='grid gap-4 md:grid-cols-3'>
        {buyerField('nombre', 'Comprador')}
        {buyerField('correo', 'Correo (opcional)', 'email')}
        {buyerField('telefono', 'Teléfono (opcional)', 'tel')}
      </div>

      <fieldset className='m-0 flex flex-col gap-3 border-0 p-0'>
        <legend className='mb-2 text-xs font-semibold uppercase tracking-widest text-(--text-secondary)'>
          Productos
        </legend>
        {lines.map((line) => (
          <div key={line.key} className='flex flex-wrap items-center gap-2'>
            <select
              aria-label='Producto'
              required
              value={line.producto_id}
              onChange={(e) => {
                const product = products.find((p) => p.id === e.target.value)
                updateLine(line.key, {
                  producto_id: e.target.value,
                  precio: product ? String(product.precio) : ''
                })
              }}
              className='h-9 min-w-56 flex-1 border-2 border-(--edge) bg-(--bg) px-2 text-sm text-(--text-primary)'>
              <option value=''>Elige un producto</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} (stock {p.stock})
                </option>
              ))}
            </select>
            <Input
              aria-label='Cantidad'
              type='number'
              min={1}
              required
              value={line.cantidad}
              onChange={(e) => updateLine(line.key, { cantidad: e.target.value })}
              className='w-20'
            />
            <Input
              aria-label='Precio por unidad'
              type='number'
              min={0}
              step='0.01'
              required
              value={line.precio}
              onChange={(e) => updateLine(line.key, { precio: e.target.value })}
              className='w-28'
            />
            <button
              type='button'
              disabled={lines.length === 1}
              onClick={() => setLines(lines.filter((l) => l.key !== line.key))}
              className='nerv-btn nerv-btn--sm'>
              Quitar
            </button>
          </div>
        ))}
        <button
          type='button'
          onClick={() =>
            setLines([...lines, emptyLine(lines[lines.length - 1].key + 1)])
          }
          className='nerv-btn nerv-btn--sm self-start'>
          Agregar producto
        </button>
      </fieldset>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='envio'>Costo de envío</Label>
        <Input
          id='envio'
          type='number'
          min={0}
          step='0.01'
          value={shipping}
          onChange={(e) => setShipping(e.target.value)}
          className='w-32'
        />
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='notas'>Notas (el cliente puede verlas)</Label>
        <Textarea
          id='notas'
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <p className='m-0 text-lg font-extrabold text-(--text-primary)'>
        Total: {money(total)}
      </p>

      {error && (
        <p
          role='alert'
          className='m-0 border-2 border-(--edge) bg-(--alert) px-4 py-2 text-sm font-semibold text-(--alert-on)'>
          {error}
        </p>
      )}

      <button
        type='submit'
        disabled={loading}
        className='nerv-btn nerv-btn--brand self-start'>
        {loading ? 'Registrando...' : 'Registrar orden'}
      </button>
    </form>
  )
}
