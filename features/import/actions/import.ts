'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/shared/lib/supabase/server'
import { verifyAdmin } from '@/shared/lib/auth'
import { buildTemplate, readRows } from '../lib/excel'
import { IMPORT_TYPES, type ImportType } from '../lib/templates'
import {
  validateBrands,
  validateContacts,
  validateOrders,
  validateProducts,
  type Existing
} from '../lib/validate'

type Client = ReturnType<typeof createClient>

const VALIDATORS = {
  marcas: validateBrands,
  productos: validateProducts,
  contactos: validateContacts,
  ordenes: validateOrders
}

const FUNCTIONS: Record<ImportType, [name: string, argument: string]> = {
  marcas: ['importar_marcas', 'p_filas'],
  productos: ['importar_productos', 'p_filas'],
  contactos: ['importar_contactos', 'p_filas'],
  ordenes: ['importar_ordenes', 'p_ordenes']
}

/** Supabase returns at most 1000 rows per request: read them all in pages. */
async function selectAll<T>(supabase: Client, table: string, columns: string) {
  const all: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order('id')
      .range(from, from + 999)
    if (error) throw error
    all.push(...(data as T[]))
    if (data.length < 1000) return all
  }
}

async function loadExisting(supabase: Client, type: ImportType): Promise<Existing> {
  const brands = () =>
    selectAll<NonNullable<Existing['brands']>[number]>(supabase, 'marcas', 'id, nombre, slug')
  const products = () =>
    selectAll<NonNullable<Existing['products']>[number]>(supabase, 'productos', 'id, nombre, codigo, slug')

  if (type === 'marcas') return { brands: await brands() }
  if (type === 'productos') return { brands: await brands(), products: await products() }
  if (type === 'ordenes') {
    const orders = await selectAll<{ referencia_importacion: string | null }>(
      supabase,
      'ordenes',
      'referencia_importacion'
    )
    return {
      products: await products(),
      references: orders.flatMap((o) => o.referencia_importacion ?? [])
    }
  }

  const { data, error } = await supabase.rpc('clientes_para_orden')
  if (error) throw error
  const known = data as { nombre: string; correo: string | null }[]
  return {
    emails: known.flatMap((c) => c.correo ?? []),
    contactNames: known.flatMap((c) => c.nombre ?? [])
  }
}

export async function downloadTemplate(type: ImportType) {
  const supabase = createClient(await cookies())
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }
  if (!IMPORT_TYPES.includes(type)) return { error: 'Plantilla desconocida.' }

  const { data } = await supabase.from('marcas').select('nombre').order('nombre')
  const file = await buildTemplate(type, data?.map((b) => b.nombre as string))
  return { filename: `plantilla-${type}.xlsx`, base64: file.toString('base64') }
}

export type ImportResult = {
  error?: string
  imported?: number
  total?: number
  errors?: string[]
  skipped?: string[]
  warnings?: string[]
  preview?: string[]
}

/**
 * Without `confirm` it only reports what would happen. With it, the file is
 * read and checked again here: nothing the browser says is trusted.
 */
export async function importFile(form: FormData): Promise<ImportResult> {
  const supabase = createClient(await cookies())
  if (!(await verifyAdmin(supabase))) return { error: 'No autorizado' }

  const type = form.get('tipo') as ImportType
  const file = form.get('archivo')
  if (!IMPORT_TYPES.includes(type) || !(file instanceof File) || !file.size) {
    return { error: 'Elige un archivo.' }
  }

  try {
    const { rows, error } = await readRows(type, await file.arrayBuffer())
    if (error) return { error }

    const result = VALIDATORS[type](rows, await loadExisting(supabase, type))
    const report = {
      total: result.records.length,
      errors: result.errors.slice(0, 50),
      skipped: result.skipped.slice(0, 50),
      warnings: result.warnings,
      preview: result.preview.slice(0, 10)
    }
    if (form.get('confirm') !== 'si') return report

    // All or nothing: a file with errors is not imported in part
    if (result.errors.length || !result.records.length) {
      return { ...report, error: 'Corrige el archivo antes de importar.' }
    }

    const [name, argument] = FUNCTIONS[type]
    const { data, error: failed } = await supabase.rpc(name, { [argument]: result.records })
    if (failed) {
      console.error('Import error:', failed)
      return { error: 'No se importó nada: la base de datos rechazó el archivo.' }
    }

    revalidatePath('/', 'layout')
    return { imported: data as number }
  } catch (err) {
    console.error('Import error:', err)
    return { error: 'No se pudo procesar el archivo.' }
  }
}
