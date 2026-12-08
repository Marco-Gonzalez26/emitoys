'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { Brand } from '@/shared/types'
import { deleteBrand, updateBrandsOrder } from '../../brand/actions/brands'
import { PageHeader, Panel } from '@/shared/components/admin/AdminUI'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { ErrorDialog } from '@/shared/components/ErrorDialog'

function SortableRow({
  brand,
  onDelete
}: {
  brand: Brand
  onDelete: (brand: Brand) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: String(brand.id) })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className='flex cursor-grab items-center gap-4 border-b border-(--border) px-4 py-3 last:border-b-0 hover:bg-(--surface-2) active:cursor-grabbing'>
      {/* Handle */}
      <div
        style={{ touchAction: 'none' }}
        className='text-(--text-secondary) hover:text-(--text-primary) transition-colors'>
        <GripVertical className='w-4 h-4' />
      </div>

      {/* Color dot */}
      <div
        className='w-3 h-3 rounded-full shrink-0'
        style={{ background: brand.color_hex }}
      />

      {/* Nombre */}
      <span className='text-sm font-semibold text-(--text-primary) flex-1'>
        {brand.nombre}
      </span>

      {/* Slug */}
      <span className='text-xs text-(--text-secondary) font-mono hidden md:block'>
        {brand.slug}
      </span>

      {/* Color hex */}
      <div className='hidden md:flex items-center gap-2'>
        <div
          className='w-5 h-5 rounded border border-border'
          style={{ background: brand.color_hex }}
        />
        <span className='text-xs text-(--text-secondary) font-mono'>
          {brand.color_hex}
        </span>
      </div>

      {/* Acciones */}
      <div className='flex items-center gap-2 ml-auto'>
        <Link
          href={`/admin/dashboard/marcas/${brand.id}/editar`}
          className='nerv-btn nerv-btn--sm'>
          Editar
        </Link>
        <button
          type='button'
          onClick={() => onDelete(brand)}
          className='cursor-pointer border-none bg-transparent p-1 text-xs font-semibold text-(--alert-ink) underline'>
          Eliminar
        </button>
      </div>
    </div>
  )
}
interface BrandsTableProps {
  initialBrands: Brand[]
}

export function BrandsTable({ initialBrands }: BrandsTableProps) {
  const [brands, setBrands] = useState<Brand[]>(initialBrands)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null)
  const [errorDialog, setErrorDialog] = useState('')

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 10 }
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = brands.findIndex((b) => b.id === active.id)
    const newIndex = brands.findIndex((b) => b.id === over.id)
    const reordered = arrayMove(brands, oldIndex, newIndex)
    // Optimistic update — se ve instantáneo
    setBrands(reordered)

    // Persistir en Supabase
    setSaving(true)
    await updateBrandsOrder(reordered.map((b, i) => ({ id: String(b.id), orden: i })))

    setSaving(false)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    const result = await deleteBrand(deleteTarget.id)
    setDeleteTarget(null)
    if (result?.error) {
      setErrorDialog(result.error)
    }
  }

   return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Marcas'
        description={saving ? 'Guardando orden...' : 'Arrastra una fila para cambiar el orden en la tienda.'}>
        <Link
          href='/admin/dashboard/marcas/nueva'
          className='nerv-btn nerv-btn--brand nerv-btn--sm'>
          Nueva marca
        </Link>
      </PageHeader>

      {/* Lista sorteable */}
      {brands.length === 0 ? (
        <div className='text-center py-16 text-(--text-secondary)'>
          No hay marcas registradas
        </div>
      ) : (
        <Panel bodyClassName='gap-0 p-0'>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}>
          <SortableContext
            items={brands.map((b) => String(b.id))}
            strategy={verticalListSortingStrategy}>
            {brands.map((brand) => (
              <SortableRow
                key={brand.id}
                brand={brand}
                onDelete={setDeleteTarget}
              />
            ))}
          </SortableContext>
        </DndContext>
        </Panel>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title='Eliminar marca'
        description={`¿Eliminar la marca "${deleteTarget?.nombre}"? Esta acción no se puede deshacer.`}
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
