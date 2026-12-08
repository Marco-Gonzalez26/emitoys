import ExcelJS from 'exceljs'
import { TEMPLATES, type ImportType } from './templates'

export const MAX_ROWS = 1000

export type Row = {
  /** Row number in the sheet, to point at errors */
  line: number
  values: Record<string, string>
}

export async function buildTemplate(type: ImportType, brands: string[] = []) {
  const { label, note, columns } = TEMPLATES[type]
  const book = new ExcelJS.Workbook()
  const data = book.addWorksheet('Datos', { views: [{ state: 'frozen', ySplit: 1 }] })
  const help = book.addWorksheet('Instrucciones')

  data.columns = columns.map((c) => ({
    header: c.key,
    key: c.key,
    width: Math.max(16, c.key.length + 4),
    style: c.text ? { numFmt: '@' } : {}
  }))

  data.getRow(1).eachCell((cell, i) => {
    cell.font = { bold: true }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      // Required columns stand out
      fgColor: { argb: columns[i - 1].required ? 'FFF7BB2A' : 'FFE5E5EA' }
    }
  })

  columns.forEach((column, i) => {
    // Brand names go in a dropdown too, so they are not mistyped
    const options = column.key === 'marca' ? brands : column.options
    const list = options?.join(',')
    if (!list || list.length > 250) return
    for (let row = 2; row <= 201; row++) {
      data.getCell(row, i + 1).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`"${list}"`]
      }
    }
  })

  help.columns = [{ width: 26 }, { width: 14 }, { width: 80 }, { width: 28 }]
  help.addRow([`Plantilla de ${label}`]).font = { bold: true, size: 14 }
  help.addRow([note])
  help.addRow(['Llena la hoja "Datos" sin cambiar los títulos de las columnas.'])
  help.addRow([])
  help.addRow(['Columna', 'Obligatoria', 'Qué va', 'Ejemplo']).font = { bold: true }
  for (const c of columns) {
    help.addRow([c.key, c.required ? 'Sí' : 'No', c.help, c.example])
  }

  return Buffer.from(await book.xlsx.writeBuffer())
}

function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return ''
  // Excel dates come as UTC midnight
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value === 'object') {
    if ('richText' in value) return value.richText.map((part) => part.text).join('').trim()
    if ('text' in value) return String(value.text).trim()
    if ('result' in value) return cellText(value.result as ExcelJS.CellValue)
    return ''
  }
  return String(value).trim()
}

export async function readRows(
  type: ImportType,
  file: ArrayBuffer
): Promise<{ rows: Row[]; error?: string }> {
  const book = new ExcelJS.Workbook()
  try {
    await book.xlsx.load(file)
  } catch {
    return { rows: [], error: 'No se pudo leer el archivo. Debe ser un Excel .xlsx.' }
  }

  const sheet = book.getWorksheet('Datos') ?? book.worksheets[0]
  if (!sheet) return { rows: [], error: 'El archivo no tiene hojas.' }

  const headers: string[] = []
  sheet.getRow(1).eachCell((cell, i) => {
    headers[i] = cellText(cell.value).toLowerCase()
  })
  const missing = TEMPLATES[type].columns.filter(
    (c) => c.required && !headers.includes(c.key)
  )
  if (missing.length) {
    return {
      rows: [],
      error: `Faltan columnas: ${missing.map((c) => c.key).join(', ')}. Usa la plantilla de ${TEMPLATES[type].label}.`
    }
  }

  const rows: Row[] = []
  sheet.eachRow((row, line) => {
    if (line === 1) return
    const values: Record<string, string> = {}
    headers.forEach((header, i) => {
      values[header] = cellText(row.getCell(i).value)
    })
    if (Object.values(values).some(Boolean)) rows.push({ line, values })
  })

  if (!rows.length) return { rows, error: 'La hoja "Datos" está vacía.' }
  if (rows.length > MAX_ROWS) {
    return { rows: [], error: `Máximo ${MAX_ROWS} filas por archivo.` }
  }
  return { rows }
}
