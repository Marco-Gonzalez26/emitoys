'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import type { Brand, ProductWithBrand } from '@/shared/types'
import { getAdminProducts, deleteProduct } from '../actions/products'
import { PageHeader, Panel, tablePanel } from '@/shared/components/admin/AdminUI'
import { Input } from '@/shared/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/shared/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/shared/components/ui/select'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { ErrorDialog } from '@/shared/components/ErrorDialog'

const ESTADO_BADGES: Record<string, string> = {
  disponible: 'nerv-tag nerv-tag--info',
  pre_venta: 'nerv-tag nerv-tag--alert',
  agotado: 'nerv-tag nerv-tag--muted'
}

export function ProductsTable({ brands }: { brands: Brand[] }) {
  const [products, setProducts] = useState<ProductWithBrand[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterBrand, setFilterBrand] = useState('all')
  const [filterEstado, setFilterEstado] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState<ProductWithBrand | null>(null)
  const [errorDialog, setErrorDialog] = useState('')

  const fetchData = async () => {
    setLoading(true)
    const productsData = await getAdminProducts()
    setProducts(productsData)
    setLoading(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData()
  }, [])

  const filtered = products.filter((p) => {
    if (!p.nombre.toLowerCase().includes(search.trim().toLowerCase())) return false
    if (filterBrand !== 'all' && p.marca_id !== filterBrand) return false
    if (filterEstado !== 'all' && p.estado !== filterEstado) return false
    return true
  })

  const handleDelete = async () => {
    if (!deleteTarget) return

    const result = await deleteProduct(deleteTarget.id)
    setDeleteTarget(null)

    if (result?.error) {
      setErrorDialog(result.error)
    } else {
      fetchData()
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader title='Productos' description='Catálogo, precios y stock.'>
        <Link
          href='/admin/dashboard/productos/nuevo'
          className='nerv-btn nerv-btn--brand nerv-btn--sm'>
          Nuevo producto
        </Link>
      </PageHeader>

      <div className='flex flex-wrap items-center gap-3'>
        <Input
          type='search'
          aria-label='Buscar productos'
          placeholder='Buscar por nombre'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='w-full sm:w-64'
        />
        <Select value={filterBrand} onValueChange={setFilterBrand}>
          <SelectTrigger aria-label='Marca' className='w-48'>
            <SelectValue placeholder='Todas las marcas' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>Todas las marcas</SelectItem>
            {brands.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterEstado} onValueChange={setFilterEstado}>
          <SelectTrigger aria-label='Estado' className='w-48'>
            <SelectValue placeholder='Todos los estados' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>Todos los estados</SelectItem>
            <SelectItem value='disponible'>Disponible</SelectItem>
            <SelectItem value='pre_venta'>Pre-venta</SelectItem>
            <SelectItem value='agotado'>Agotado</SelectItem>
          </SelectContent>
        </Select>
        <span className='ml-auto text-sm text-(--text-secondary)'>
          {filtered.length} de {products.length}
        </span>
      </div>

      {loading ? (
        <div className='flex items-center justify-center py-16'>
          <div className='w-8 h-8 border-2 border-(--brand) border-t-transparent rounded-full animate-spin' />
        </div>
      ) : filtered.length === 0 ? (
        <div className='text-center py-16 text-[var(--text-secondary)]'>
          No hay productos
          {products.length > 0 ? ' con esos filtros' : ' registrados'}
        </div>
      ) : (
        <Panel bodyClassName={tablePanel}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Marca</TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className='text-right'>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className='flex items-center gap-3'>
                      {product.imagenes?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.imagenes[0].url}
                          alt={product.nombre}
                          className='w-10 h-10 object-cover border border-[var(--border)]'
                        />
                      ) : (
                        <div className='w-10 h-10 bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] text-xs'>
                          IMG
                        </div>
                      )}
                      <div className='text-wrap'>
                        <p className='text-sm font-semibold text-[var(--text-primary)]'>
                          {product.nombre}
                        </p>
                        <p className='text-xs text-[var(--text-secondary)]'>
                          {product.escala ?? '—'}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className='text-sm text-[var(--text-secondary)]'>
                    {product.marca?.nombre ?? '—'}
                  </TableCell>
                  <TableCell>
                    <div className='text-sm'>
                      <span className='font-semibold text-[var(--text-primary)]'>
                        ${product.precio.toFixed(2)}
                      </span>
                      {product.precio_oferta && (
                        <span className='ml-2 text-xs text-[var(--brand-ink)] line-through'>
                          ${product.precio_oferta.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className='text-sm text-[var(--text-primary)]'>
                    {product.stock}
                  </TableCell>
                  <TableCell>
                    <span
                      className={ESTADO_BADGES[product.estado] ?? 'nerv-tag'}>
                      {product.estado === 'disponible'
                        ? 'Disponible'
                        : product.estado === 'pre_venta'
                          ? 'Pre-venta'
                          : 'Agotado'}
                    </span>
                  </TableCell>
                  <TableCell className='text-right'>
                    <div className='flex items-center justify-end gap-2'>
                      <Link
                        href={`/admin/dashboard/productos/${product.id}/editar`}
                        className='nerv-btn nerv-btn--sm'>
                        Editar
                      </Link>
                      <button
                        type='button'
                        onClick={() => setDeleteTarget(product)}
                        className='cursor-pointer border-none bg-transparent p-1 text-xs font-semibold text-(--alert-ink) underline'>
                        Eliminar
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
        title='Eliminar producto'
        description={`¿Eliminar "${deleteTarget?.nombre}"? Esta acción no se puede deshacer.`}
        confirmLabel='Eliminar'
        onConfirm={handleDelete}
      />
      <ErrorDialog
        open={!!errorDialog}
        onOpenChange={(open) => { if (!open) setErrorDialog('') }}
        description={errorDialog}
      />
    </div>
  )
}
