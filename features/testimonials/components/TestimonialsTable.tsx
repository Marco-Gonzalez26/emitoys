'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Star } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { Testimonial } from '@/shared/types'
import {
  deleteTestimonial,
  toggleTestimonialActive
} from '../actions/testimonials'
import { PageHeader, Panel, tablePanel } from '@/shared/components/admin/AdminUI'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/shared/components/ui/table'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { ErrorDialog } from '@/shared/components/ErrorDialog'

interface TestimonialsTableProps {
  initialTestimonials: Testimonial[]
}

export function TestimonialsTable({
  initialTestimonials
}: TestimonialsTableProps) {
  const [testimonials, setTestimonials] = useState<Testimonial[]>(initialTestimonials)
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null)
  const [errorDialog, setErrorDialog] = useState('')

  const handleToggle = async (t: Testimonial) => {
    const next = !t.activo
    setTestimonials((prev) =>
      prev.map((item) => (item.id === t.id ? { ...item, activo: next } : item))
    )
    const result = await toggleTestimonialActive(t.id, next)
    if (result?.error) {
      setTestimonials((prev) =>
        prev.map((item) =>
          item.id === t.id ? { ...item, activo: t.activo } : item
        )
      )
      setErrorDialog(result.error)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    const result = await deleteTestimonial(deleteTarget.id)
    setDeleteTarget(null)
    if (result?.error) {
      setErrorDialog(result.error)
    } else {
      setTestimonials((prev) =>
        prev.filter((item) => item.id !== deleteTarget.id)
      )
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader title='Testimonios' description='Opiniones que se muestran en la tienda.'>
        <Link
          href='/admin/dashboard/testimonios/nueva'
          className='nerv-btn nerv-btn--brand nerv-btn--sm'>
          Nuevo testimonio
        </Link>
      </PageHeader>

      <Panel bodyClassName={tablePanel}>
        {testimonials.length === 0 ? (
          <p className='m-0 p-8 text-center text-(--text-secondary)'>
            No hay testimonios registrados
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Comentario</TableHead>
                <TableHead>Estrellas</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className='text-right'>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {testimonials.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className='flex items-center gap-3'>
                      {t.foto_url ? (
                        <Image
                          src={t.foto_url}
                          alt=''
                          width={40}
                          height={40}
                          className='h-10 w-10 shrink-0 border border-(--border) object-cover'
                        />
                      ) : (
                        <div className='flex h-10 w-10 shrink-0 items-center justify-center bg-(--brand) font-extrabold text-(--brand-on)'>
                          {t.nombre_cliente.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span className='font-semibold'>{t.nombre_cliente}</span>
                    </div>
                  </TableCell>
                  <TableCell className='min-w-64 text-wrap text-(--text-secondary)'>
                    <p className='m-0 line-clamp-2'>{t.comentario}</p>
                  </TableCell>
                  <TableCell>
                    <span className='flex gap-0.5' aria-label={`${t.estrellas} de 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          aria-hidden='true'
                          className={cn(
                            'h-3.5 w-3.5',
                            i < t.estrellas
                              ? 'fill-(--alert) text-(--edge)'
                              : 'fill-(--surface-2) text-(--surface-2)'
                          )}
                        />
                      ))}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={cn('nerv-tag', t.activo ? 'nerv-tag--go' : 'nerv-tag--muted')}>
                      {t.activo ? 'Visible' : 'Oculto'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className='flex items-center justify-end gap-2'>
                      <button type='button' onClick={() => handleToggle(t)} className='nerv-btn nerv-btn--sm'>
                        {t.activo ? 'Ocultar' : 'Mostrar'}
                      </button>
                      <Link
                        href={`/admin/dashboard/testimonios/${t.id}/editar`}
                        className='nerv-btn nerv-btn--sm'>
                        Editar
                      </Link>
                      <button
                        type='button'
                        onClick={() => setDeleteTarget(t)}
                        className='cursor-pointer border-none bg-transparent p-1 text-xs font-semibold text-(--alert-ink) underline'>
                        Eliminar
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title='Eliminar testimonio'
        description={`¿Eliminar el testimonio de "${deleteTarget?.nombre_cliente}"? Esta acción no se puede deshacer.`}
        confirmLabel='Eliminar'
        onConfirm={handleDelete}
      />
      <ErrorDialog
        open={!!errorDialog}
        onOpenChange={(open) => {
          if (!open) setErrorDialog('')
        }}
        description={errorDialog}
      />
    </div>
  )
}