'use client'

import { useState } from 'react'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import {
  createOrder,
  type KnownCustomer,
  type ProductOption
} from '../actions/orders'
import { money } from '../status'
import { ProductPicker } from './ProductPicker'
import { tierFor } from '@/shared/lib/tiers'
import type { Payment, Tier } from '@/shared/types'
import { PaymentFields } from './PaymentFields'

const sectionTitle =
  'mb-3 text-xs font-semibold uppercase tracking-widest text-(--text-secondary)'
const hint = 'm-0 text-xs text-(--text-secondary)'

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

type Buyer = { nombre: string; correo: string; telefono: string }

const same = (a: string | null, b: string) =>
  !!a && a.trim().toLowerCase() === b.trim().toLowerCase()

export function OrderForm({
  products,
  customers,
  tiers,
  seller
}: {
  products: ProductOption[]
  customers: KnownCustomer[]
  tiers: Tier[]
  seller: string
}) {
  const [payment, setPayment] = useState<Payment>({
    vendedor: seller,
    modalidad: 'inmediata',
    metodo_pago: '',
    abonado: '0'
  })
  const [buyer, setBuyer] = useState<Buyer>({ nombre: '', correo: '', telefono: '' })
  // Fields we filled ourselves, so they can be replaced or cleared later.
  const [autofilled, setAutofilled] = useState<(keyof Buyer)[]>([])
  const [match, setMatch] = useState<KnownCustomer | null>(null)
  const [lines, setLines] = useState<Line[]>([emptyLine(0)])
  const [shipping, setShipping] = useState('0')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const tier = match?.tiene_cuenta ? tierFor(match.ordenes, tiers).current : null

  const total =
    lines.reduce((sum, l) => sum + Number(l.cantidad) * Number(l.precio), 0) +
    Number(shipping)

  const updateLine = (key: number, patch: Partial<Line>) =>
    setLines((current) =>
      current.map((l) => (l.key === key ? { ...l, ...patch } : l))
    )

  const changeBuyer = (name: keyof Buyer, value: string) => {
    const next = { ...buyer, [name]: value }
    const mine = autofilled.filter((field) => field !== name)
    mine.forEach((field) => (next[field] = ''))

    // A name shared by several customers is ambiguous: do not guess.
    const found =
      name === 'telefono'
        ? []
        : customers.filter((c) => same(c[name], value))
    const customer = found.length === 1 ? found[0] : null

    const filled: (keyof Buyer)[] = []
    if (customer) {
      for (const field of ['nombre', 'correo', 'telefono'] as const) {
        if (field !== name && !next[field] && customer[field]) {
          next[field] = customer[field]
          filled.push(field)
        }
      }
    }

    setBuyer(next)
    setAutofilled(filled)
    setMatch(name === 'telefono' ? match : customer)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (lines.some((l) => !l.producto_id)) {
      setError('Elige un producto en cada línea.')
      return
    }
    setLoading(true)

    // On success the action redirects to the new order.
    const result = await createOrder({
      ...buyer,
      correo: buyer.correo.trim(),
      costoEnvio: Number(shipping),
      notas: notes,
      pago: payment,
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
    placeholder: string,
    help: string,
    type = 'text'
  ) => (
    <div className='flex flex-col gap-2'>
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={type}
        placeholder={placeholder}
        aria-describedby={`${name}-ayuda`}
        required={name === 'nombre'}
        autoComplete='off'
        list={name === 'telefono' ? undefined : `${name}-clientes`}
        value={buyer[name]}
        onChange={(e) => changeBuyer(name, e.target.value)}
      />
      <p id={`${name}-ayuda`} className={hint}>
        {help}
      </p>
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className='flex max-w-3xl flex-col gap-8'>
      <fieldset className='m-0 border-0 p-0'>
        <legend className={sectionTitle}>Datos del comprador</legend>
        <div className='grid gap-4 md:grid-cols-3'>
          {buyerField('nombre', 'Nombre del comprador', 'Ej. Ana Pérez', 'Obligatorio.')}
          {buyerField('correo', 'Correo (opcional)', 'cliente@correo.com', 'Con este correo verá la orden en su cuenta.', 'email')}
          {buyerField('telefono', 'Teléfono (opcional)', '09XXXXXXXX', 'El número de WhatsApp de la venta.', 'tel')}
        </div>
        {(['nombre', 'correo'] as const).map((field) => (
          <datalist key={field} id={`${field}-clientes`}>
            {customers.map(
              (c, i) => c[field] && <option key={i} value={c[field]} />
            )}
          </datalist>
        ))}
        {match && (
          <p role='status' className='mt-3 mb-0 text-sm font-semibold text-(--signal-ink)'>
            Cliente encontrado: {match.nombre}
            {match.tiene_cuenta ? ' (tiene cuenta)' : ' (compró antes, sin cuenta)'}.
          </p>
        )}
        {tier && (
          <p className='mt-1 mb-0 text-sm text-(--text-primary)'>
            <span className='nerv-tag nerv-tag--alert'>{tier.nombre}</span>{' '}
            {tier.beneficios}
          </p>
        )}
      </fieldset>

      <fieldset className='m-0 flex flex-col gap-3 border-0 p-0'>
        <legend className='mb-2 text-xs font-semibold uppercase tracking-widest text-(--text-secondary)'>
          Productos vendidos
        </legend>
        {lines.map((line) => (
          <div
            key={line.key}
            className='grid grid-cols-2 items-end gap-3 border-b border-(--border) pb-3 md:grid-cols-[minmax(0,1fr)_5rem_8rem_6rem_auto]'>
            <div className='col-span-2 flex flex-col gap-2 md:col-span-1'>
              <Label htmlFor={`producto-${line.key}`}>Producto</Label>
              <ProductPicker
                id={`producto-${line.key}`}
                products={products}
                value={line.producto_id}
                onChange={(product) =>
                  updateLine(line.key, {
                    producto_id: product.id,
                    precio: String(product.precio)
                  })
                }
              />
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor={`cantidad-${line.key}`}>Cantidad</Label>
              <Input
                id={`cantidad-${line.key}`}
                type='number'
                min={1}
                max={products.find((p) => p.id === line.producto_id)?.stock}
                required
                value={line.cantidad}
                onChange={(e) => updateLine(line.key, { cantidad: e.target.value })}
              />
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor={`precio-${line.key}`}>Precio unitario ($)</Label>
              <Input
                id={`precio-${line.key}`}
                type='number'
                min={0}
                step='0.01'
                required
                value={line.precio}
                onChange={(e) => updateLine(line.key, { precio: e.target.value })}
              />
            </div>
            <div className='flex flex-col gap-2'>
              <span className='text-sm font-medium text-(--text-primary)'>Subtotal</span>
              <output className='flex h-9 items-center text-sm font-semibold text-(--text-primary)'>
                {money(Number(line.cantidad) * Number(line.precio))}
              </output>
            </div>
            <button
              type='button'
              disabled={lines.length === 1}
              onClick={() => setLines(lines.filter((l) => l.key !== line.key))}
              className='nerv-btn nerv-btn--sm justify-self-end'>
              Quitar
            </button>
          </div>
        ))}
        <p className={hint}>
          El precio se llena con el del producto; cámbialo si acordaste otro.
        </p>
        <button
          type='button'
          onClick={() =>
            setLines([...lines, emptyLine(lines[lines.length - 1].key + 1)])
          }
          className='nerv-btn nerv-btn--sm self-start'>
          Agregar producto
        </button>
      </fieldset>

      <fieldset className='m-0 border-0 p-0'>
        <legend className={sectionTitle}>Pago</legend>
        <PaymentFields value={payment} onChange={setPayment} />
      </fieldset>

      <fieldset className='m-0 flex flex-col gap-4 border-0 p-0'>
        <legend className={sectionTitle}>Envío y notas</legend>
        <div className='flex flex-col gap-2'>
          <Label htmlFor='envio'>Costo de envío ($)</Label>
          <Input
            id='envio'
            type='number'
            min={0}
            step='0.01'
            aria-describedby='envio-ayuda'
            value={shipping}
            onChange={(e) => setShipping(e.target.value)}
            className='w-32'
          />
          <p id='envio-ayuda' className={hint}>
            Deja 0 si no se cobra envío.
          </p>
        </div>
        <div className='flex flex-col gap-2'>
          <Label htmlFor='notas'>Notas (el cliente puede verlas)</Label>
          <Textarea
            id='notas'
            placeholder='Ej. Entrega acordada para el viernes'
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </fieldset>

      <dl className='m-0 grid max-w-xs grid-cols-2 gap-1 text-sm text-(--text-secondary)'>
        <dt>Productos</dt>
        <dd className='m-0 text-right'>{money(total - Number(shipping))}</dd>
        <dt>Envío</dt>
        <dd className='m-0 text-right'>{money(Number(shipping))}</dd>
        <dt className='text-lg font-extrabold text-(--text-primary)'>Total</dt>
        <dd className='m-0 text-right text-lg font-extrabold text-(--text-primary)'>
          {money(total)}
        </dd>
      </dl>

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
