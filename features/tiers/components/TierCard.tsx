import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'
import { tierFor } from '@/shared/lib/tiers'
import type { Tier } from '@/shared/types'

export function TierCard({ orders, tiers }: { orders: number; tiers: Tier[] }) {
  const { current, next } = tierFor(orders, tiers)
  if (!current) return null

  const progress = next
    ? ((orders - current.min_ordenes) / (next.min_ordenes - current.min_ordenes)) * 100
    : 100
  const missing = next ? next.min_ordenes - orders : 0

  return (
    <NervPanel cut={18}>
      <NervHead label='Mi nivel' />
      <div className='flex flex-col gap-3 p-6 text-sm text-(--text-primary)'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <span className='nerv-tag nerv-tag--alert'>{current.nombre}</span>
          <span className='text-(--text-secondary)'>
            {orders} {orders === 1 ? 'orden' : 'órdenes'}
          </span>
        </div>
        <div
          role='progressbar'
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label='Progreso al siguiente nivel'
          className='h-3 border-2 border-(--edge) bg-(--surface-2)'>
          <div className='h-full bg-(--brand)' style={{ width: `${progress}%` }} />
        </div>
        <p className='m-0 text-(--text-secondary)'>
          {next
            ? `Te ${missing === 1 ? 'falta 1 orden' : `faltan ${missing} órdenes`} para llegar a ${next.nombre}.`
            : 'Ya estás en el nivel más alto.'}
        </p>
        {current.beneficios && (
          <p className='m-0 whitespace-pre-wrap'>{current.beneficios}</p>
        )}
      </div>
    </NervPanel>
  )
}
