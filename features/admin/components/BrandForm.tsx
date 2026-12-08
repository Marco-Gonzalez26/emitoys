'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Brand } from '@/shared/types'
import {
  createBrand,
  updateBrand,
  deleteBrand
} from '../../brand/actions/brands'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { ImageUploader } from './ImageUploader'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import {
  column,
  formColumns,
  FormActions,
  FormError,
  PageHeader,
  Panel
} from '@/shared/components/admin/AdminUI'
import { TrashIcon } from 'lucide-react'

interface BrandFormProps {
  brand?: Brand
}

export function BrandForm({ brand }: BrandFormProps) {
  const router = useRouter()
  const [nombre, setNombre] = useState(brand?.nombre ?? '')
  const [slug, setSlug] = useState(brand?.slug ?? '')
  const [colorHex, setColorHex] = useState(brand?.color_hex ?? '#6B2FBF')
  const [logoUrl, setLogoUrl] = useState(brand?.logo_url ?? '')
  const [orden, setOrden] = useState(brand?.orden ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = brand
      ? await updateBrand(brand.id, {
          nombre,
          slug,
          color_hex: colorHex,
          logo_url: logoUrl || undefined,
          orden: Number(orden)
        })
      : await createBrand({
          nombre,
          slug,
          color_hex: colorHex,
          logo_url: logoUrl || undefined
        })

    setLoading(false)

    if (result?.error) {
      setError(result.error)
    } else {
      router.push('/admin/dashboard/marcas')
    }
  }

  const handleDelete = async () => {
    if (!brand) return
    setShowDeleteConfirm(false)

    setLoading(true)
    const result = await deleteBrand(brand.id)
    setLoading(false)

    if (result?.error) {
      setError(result.error)
    } else {
      router.push('/admin/dashboard/marcas')
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title={brand ? 'Editar marca' : 'Nueva marca'}
        back={{ href: '/admin/dashboard/marcas', label: 'Marcas' }}
      />

      <form onSubmit={handleSubmit} className={formColumns}>
        <Panel title='Información'>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='nombre'>Nombre</Label>
            <Input
              id='nombre'
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value)
                if (!brand) {
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/\s+/g, '-')
                      .replace(/[^a-z0-9-]/g, '')
                  )
                }
              }}
              required
              placeholder='Hot Wheels'
            />
          </div>

          <div className='flex flex-col gap-2'>
            <Label htmlFor='slug'>Slug</Label>
            <Input
              id='slug'
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
              placeholder='hot-wheels'
            />
          </div>

          <div className='flex flex-col gap-2'>
            <Label>Color</Label>
            <div className='flex items-center gap-3'>
              <input
                type='color'
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                className='w-12 h-10 rounded-lg border border-border cursor-pointer bg-transparent'
              />
              <Input
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                required
                placeholder='#6B2FBF'
                className='font-mono'
              />
            </div>
          </div>
          <div className='flex flex-col gap-2'>
            <Label>Orden</Label>
            <Input
              value={orden}
              onChange={(e) => setOrden(e.target.value)}
              required
              placeholder='1'
            />
          </div>
        </Panel>

        <div className={column}>
          <Panel title='Logo'>
            <div className='flex flex-col gap-2'>
              <Label>Logo / Imagen</Label>
              {logoUrl ? (
                <div className='relative group'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoUrl}
                    alt='Logo preview'
                    className='w-full h-32 object-contain rounded-xl border border-border bg-(--surface)'
                  />
                  <button
                    type='button'
                    onClick={() => setLogoUrl('')}
                    className='absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500 text-white text-xs flex items-center justify-center  transition-opacity cursor-pointer border-none'>
                    <TrashIcon className='w-4 h-4' />
                  </button>
                </div>
              ) : (
                <ImageUploader onUpload={setLogoUrl} disabled={loading} />
              )}
            </div>
          </Panel>

          <FormError>{error}</FormError>
          <FormActions
            loading={loading}
            onCancel={() => router.push('/admin/dashboard/marcas')}
            onDelete={brand ? () => setShowDeleteConfirm(true) : undefined}
          />
        </div>
      </form>
      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title='Eliminar marca'
        description='¿Eliminar esta marca? Esta acción no se puede deshacer.'
        confirmLabel='Eliminar'
        onConfirm={handleDelete}
      />
    </div>
  )
}
