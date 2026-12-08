import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'
import { cn } from '@/shared/lib/utils'

/** Building blocks that keep every admin screen laid out the same way. */

export function PageHeader({
  title,
  description,
  back,
  children
}: {
  title: string
  description?: string
  back?: { href: string; label: string }
  /** Page actions, aligned to the right */
  children?: ReactNode
}) {
  return (
    <header className='flex flex-col gap-2'>
      {back && (
        <Link
          href={back.href}
          className='flex w-max items-center gap-1 text-xs font-semibold text-(--text-secondary) no-underline hover:text-(--text-primary)'>
          <ArrowLeft className='h-3.5 w-3.5' />
          {back.label}
        </Link>
      )}
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
            {title}
          </h1>
          {description && (
            <p className='mt-1 mb-0 text-sm text-(--text-secondary)'>{description}</p>
          )}
        </div>
        {children && <div className='flex flex-wrap items-center gap-3'>{children}</div>}
      </div>
    </header>
  )
}

export function Panel({
  title,
  className,
  bodyClassName,
  children
}: {
  title?: string
  className?: string
  bodyClassName?: string
  children: ReactNode
}) {
  return (
    <NervPanel cut={14} className={cn('min-w-0', className)}>
      {title && <NervHead label={title} />}
      <div className={cn('flex flex-col gap-4 p-5 text-sm text-(--text-primary)', bodyClassName)}>
        {children}
      </div>
    </NervPanel>
  )
}

/** Panel without padding, for tables that run edge to edge. */
export const tablePanel = 'gap-0 p-0 [&_td]:px-4 [&_td]:py-3 [&_th]:px-4'

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p
      role='alert'
      className='m-0 border-2 border-(--edge) bg-(--alert) px-4 py-2 text-sm font-semibold text-(--alert-on)'>
      {children}
    </p>
  )
}

export function FormActions({
  loading,
  onCancel,
  onDelete
}: {
  loading: boolean
  onCancel: () => void
  /** Only when editing */
  onDelete?: () => void
}) {
  return (
    <div className='flex flex-col gap-3'>
      <button type='submit' disabled={loading} className='nerv-btn nerv-btn--brand nerv-btn--block'>
        {loading ? 'Guardando...' : 'Guardar'}
      </button>
      <button type='button' onClick={onCancel} disabled={loading} className='nerv-btn nerv-btn--block'>
        Cancelar
      </button>
      {onDelete && (
        <button
          type='button'
          onClick={onDelete}
          disabled={loading}
          className='cursor-pointer border-none bg-transparent p-1 text-xs font-semibold text-(--alert-ink) underline'>
          Eliminar
        </button>
      )}
    </div>
  )
}

/** Two columns: the main data on the left, status and actions on the right. */
export const formColumns = 'grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]'
export const column = 'flex min-w-0 flex-col gap-6'
