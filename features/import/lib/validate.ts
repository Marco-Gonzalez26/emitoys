import type { Row } from './excel'
import {
  ESCALAS,
  ESTADOS_ORDEN,
  ESTADOS_PRODUCTO,
  MODALIDADES
} from './templates'

/** What is already in the database, to resolve names and skip duplicates. */
export type Existing = {
  brands?: { id: string; nombre: string; slug: string }[]
  products?: { id: string; nombre: string; codigo: string | null; slug: string }[]
  emails?: string[]
  contactNames?: string[]
  references?: string[]
}

export type Validation = {
  /** Ready to send to the import function */
  records: Record<string, unknown>[]
  errors: string[]
  skipped: string[]
  warnings: string[]
  /** One line per record, for the preview */
  preview: string[]
}

const IMAGE_HOSTS = /^(res\.cloudinary\.com|images\.unsplash\.com|.+\.supabase\.co|.+\.cdn-docs-ck\.com)$/

const key = (text: string) => text.trim().toLowerCase()

export const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Reads "24", "24.5", "24,50" and "$24". Returns null when it is not a number. */
function number(text: string) {
  const clean = text.replace(/[$\s]/g, '').replace(',', '.')
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : null
}

const whole = (text: string) => (/^\d+$/.test(text) ? Number(text) : null)

/** Noon in Ecuador, so the day never shifts between time zones. */
function date(text: string) {
  const local = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  const iso = local
    ? `${local[3]}-${local[2].padStart(2, '0')}-${local[1].padStart(2, '0')}`
    : text
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const parsed = new Date(`${iso}T17:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(iso)
    ? parsed.toISOString()
    : null
}

function phone(text: string) {
  // Excel drops the leading zero of a mobile number typed as a number
  return /^9\d{8}$/.test(text) ? `0${text}` : text || null
}

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)

/** Collects the problems of one row, each prefixed with its line number. */
function checker(line: number, errors: string[]) {
  let failed = false
  const fail = (message: string) => {
    failed = true
    errors.push(`Fila ${line}: ${message}`)
  }
  return {
    fail,
    get failed() {
      return failed
    },
    required(value: string | undefined, column: string) {
      if (!value) fail(`falta ${column}.`)
      return value ?? ''
    },
    parse<T>(value: string | undefined, column: string, read: (v: string) => T | null) {
      if (!value) return null
      const result = read(value)
      if (result === null) fail(`${column} no es válido ("${value}").`)
      return result
    },
    option(value: string | undefined, column: string, options: string[], fallback: string) {
      if (!value) return fallback
      const found = options.find((o) => o === key(value))
      if (!found) fail(`${column} debe ser: ${options.join(', ')}.`)
      return found ?? fallback
    }
  }
}

const empty = (): Validation => ({
  records: [],
  errors: [],
  skipped: [],
  warnings: [],
  preview: []
})

function unique(base: string, taken: Set<string>) {
  let slug = base || 'sin-nombre'
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`
  taken.add(slug)
  return slug
}

export function validateBrands(rows: Row[], existing: Existing): Validation {
  const result = empty()
  const names = new Set(existing.brands?.map((b) => key(b.nombre)))
  const slugs = new Set(existing.brands?.map((b) => b.slug))

  for (const { line, values } of rows) {
    const check = checker(line, result.errors)
    const nombre = check.required(values.nombre, 'nombre')
    const color = check.required(values.color_hex, 'color_hex')
    if (color && !/^#[0-9a-f]{6}$/i.test(color)) check.fail('color_hex debe ser como #FF3D3D.')
    const orden = check.parse(values.orden, 'orden', whole)
    if (values.logo_url && !values.logo_url.startsWith('https://')) {
      check.fail('logo_url debe empezar con https://.')
    }
    if (check.failed) continue

    if (names.has(key(nombre))) {
      result.skipped.push(`Fila ${line}: la marca "${nombre}" ya existe.`)
      continue
    }
    names.add(key(nombre))
    result.records.push({
      nombre,
      color_hex: color,
      slug: unique(slugify(values.slug || nombre), slugs),
      orden: orden ?? 0,
      logo_url: values.logo_url || null
    })
    result.preview.push(`${nombre} · ${color}`)
  }
  return result
}

export function validateProducts(rows: Row[], existing: Existing): Validation {
  const result = empty()
  const brands = new Map(existing.brands?.map((b) => [key(b.nombre), b.id]))
  const names = new Set(existing.products?.map((p) => key(p.nombre)))
  const codes = new Set(existing.products?.flatMap((p) => (p.codigo ? [key(p.codigo)] : [])))
  const slugs = new Set(existing.products?.map((p) => p.slug))

  for (const { line, values } of rows) {
    const check = checker(line, result.errors)
    const nombre = check.required(values.nombre, 'nombre')
    const marca = check.required(values.marca, 'marca')
    const marcaId = brands.get(key(marca))
    if (marca && !marcaId) check.fail(`la marca "${marca}" no existe. Créala o impórtala primero.`)

    check.required(values.precio, 'precio')
    const precio = check.parse(values.precio, 'precio', number)
    check.required(values.stock, 'stock')
    const stock = check.parse(values.stock, 'stock', whole)
    const oferta = check.parse(values.precio_oferta, 'precio_oferta', number)
    const cupo = check.parse(values.pre_venta_cupo_total, 'pre_venta_cupo_total', (v) => whole(v) || null)
    const cierre = check.parse(values.pre_venta_fecha_cierre, 'pre_venta_fecha_cierre', date)
    const estado = check.option(values.estado, 'estado', ESTADOS_PRODUCTO, stock === 0 ? 'agotado' : 'disponible')
    const destacado = check.option(values.es_destacado, 'es_destacado', ['si', 'sí', 'no'], 'no')
    const nuevo = check.option(values.es_nuevo, 'es_nuevo', ['si', 'sí', 'no'], 'no')
    if (values.escala && !ESCALAS.includes(values.escala)) {
      check.fail(`escala debe ser: ${ESCALAS.join(', ')}.`)
    }

    // Next only serves images from these hosts: any other would break the store
    if (values.imagen_url) {
      let host = ''
      try {
        const url = new URL(values.imagen_url)
        if (url.protocol === 'https:') host = url.hostname
      } catch {}
      if (!IMAGE_HOSTS.test(host)) {
        check.fail('imagen_url debe ser un enlace https de Cloudinary o Supabase.')
      }
    }
    if (check.failed) continue

    const codigo = values.codigo || null
    if (codigo ? codes.has(key(codigo)) : names.has(key(nombre))) {
      result.skipped.push(`Fila ${line}: "${codigo ?? nombre}" ya existe.`)
      continue
    }
    names.add(key(nombre))
    if (codigo) codes.add(key(codigo))

    result.records.push({
      marca_id: marcaId,
      nombre,
      codigo,
      slug: unique(slugify(nombre), slugs),
      descripcion: values.descripcion || null,
      escala: values.escala || null,
      precio,
      precio_oferta: oferta,
      stock,
      estado,
      pre_venta_fecha_cierre: cierre,
      pre_venta_cupo_total: cupo,
      es_destacado: destacado !== 'no',
      es_nuevo: nuevo !== 'no',
      imagen_url: values.imagen_url || null
    })
    result.preview.push(`${nombre} · ${marca} · $${precio} · stock ${stock}`)
  }
  return result
}

export function validateContacts(rows: Row[], existing: Existing): Validation {
  const result = empty()
  const emails = new Set(existing.emails)
  const names = new Set(existing.contactNames?.map(key))

  for (const { line, values } of rows) {
    const check = checker(line, result.errors)
    const nombre = check.required(values.nombre, 'nombre')
    const correo = values.correo ? key(values.correo) : null
    if (correo && !isEmail(correo)) check.fail(`correo no es válido ("${values.correo}").`)
    if (check.failed) continue

    if (correo ? emails.has(correo) : names.has(key(nombre))) {
      result.skipped.push(`Fila ${line}: "${correo ?? nombre}" ya está registrado.`)
      continue
    }
    if (correo) emails.add(correo)
    names.add(key(nombre))
    result.records.push({ nombre, correo, telefono: phone(values.telefono ?? '') })
    result.preview.push([nombre, correo, phone(values.telefono ?? '')].filter(Boolean).join(' · '))
  }
  return result
}

export function validateOrders(rows: Row[], existing: Existing): Validation {
  const result = empty()
  const done = new Set(existing.references?.map(key))
  const byCode = new Map(existing.products?.flatMap((p) => (p.codigo ? [[key(p.codigo), p]] : [])))
  const byName = new Map(existing.products?.map((p) => [key(p.nombre), p]))
  const unknown = new Set<string>()

  const groups = new Map<string, Row[]>()
  for (const row of rows) {
    const reference = row.values.referencia
    if (!reference) {
      result.errors.push(`Fila ${row.line}: falta referencia.`)
      continue
    }
    groups.set(key(reference), [...(groups.get(key(reference)) ?? []), row])
  }

  for (const [reference, group] of groups) {
    const head = group[0]
    if (done.has(reference)) {
      result.skipped.push(`Venta "${head.values.referencia}": ya fue importada.`)
      continue
    }

    const before = result.errors.length
    const items = group.map(({ line, values }) => {
      const check = checker(line, result.errors)
      const text = check.required(values.producto, 'producto')
      check.required(values.cantidad, 'cantidad')
      const cantidad = check.parse(values.cantidad, 'cantidad', (v) => whole(v) || null)
      check.required(values.precio_unidad, 'precio_unidad')
      const precio = check.parse(values.precio_unidad, 'precio_unidad', number)
      const product = byCode.get(key(text)) ?? byName.get(key(text))
      if (text && !product) unknown.add(text)
      return {
        producto_id: product?.id ?? null,
        nombre_producto: product?.nombre ?? text,
        cantidad: cantidad ?? 0,
        precio_unidad: precio ?? 0
      }
    })

    const { line, values } = head
    const check = checker(line, result.errors)
    const nombre = check.required(values.comprador_nombre, 'comprador_nombre')
    check.required(values.fecha, 'fecha')
    const fecha = check.parse(values.fecha, 'fecha', date)
    if (fecha && new Date(fecha) > new Date()) check.fail('fecha está en el futuro.')
    const estado = check.option(values.estado, 'estado', ESTADOS_ORDEN, 'entregada')
    const modalidad = check.option(values.modalidad, 'modalidad', MODALIDADES, 'inmediata')
    const envio = check.parse(values.costo_envio, 'costo_envio', number) ?? 0
    const paid = check.parse(values.abonado, 'abonado', number)
    const correo = values.comprador_correo ? key(values.comprador_correo) : null
    if (correo && !isEmail(correo)) check.fail('comprador_correo no es válido.')

    const total =
      Math.round((items.reduce((sum, i) => sum + i.cantidad * i.precio_unidad, 0) + envio) * 100) / 100
    if (paid !== null && paid > total) check.fail(`abonado supera el total ($${total}).`)
    if (result.errors.length > before) continue

    result.records.push({
      referencia: values.referencia,
      fecha,
      estado,
      comprador_nombre: nombre,
      comprador_correo: correo,
      comprador_telefono: phone(values.comprador_telefono ?? ''),
      costo_envio: envio,
      abonado: paid ?? (estado === 'cancelada' ? 0 : total),
      modalidad,
      metodo_pago: values.metodo_pago || null,
      vendedor: values.vendedor || null,
      notas: values.notas || null,
      items
    })
    result.preview.push(
      `${values.referencia} · ${values.fecha} · ${nombre} · ${items.length} línea(s) · $${total} · ${estado}`
    )
  }

  if (unknown.size) {
    result.warnings.push(
      `${unknown.size} producto(s) no están en el catálogo y se guardarán solo como texto: ${[...unknown].slice(0, 10).join(', ')}${unknown.size > 10 ? '…' : ''}`
    )
  }
  return result
}
