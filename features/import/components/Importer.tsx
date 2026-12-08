'use client'

import { useState, useTransition } from 'react'
import { column, FormError, Panel } from '@/shared/components/admin/AdminUI'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { downloadTemplate, importFile, type ImportResult } from '../actions/import'
import { TEMPLATES, type ImportType } from '../lib/templates'

const MAX_BYTES = 3.5 * 1024 * 1024

function List({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null
  return (
    <div>
      <p className='m-0 mb-1 font-semibold'>{title}</p>
      <ul className='m-0 max-h-48 overflow-y-auto pl-5 text-(--text-secondary)'>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

export function Importer({ type }: { type: ImportType }) {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [pending, startTransition] = useTransition()
  const { label, note, columns } = TEMPLATES[type]

  const download = () =>
    startTransition(async () => {
      const template = await downloadTemplate(type)
      if (!template.base64) {
        setResult({ error: template.error })
        return
      }
      const link = document.createElement('a')
      link.href = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${template.base64}`
      link.download = template.filename
      link.click()
    })

  const send = (selected: File, confirm: boolean) => {
    const data = new FormData()
    data.set('tipo', type)
    data.set('archivo', selected)
    if (confirm) data.set('confirm', 'si')
    startTransition(async () => setResult(await importFile(data)))
  }

  const choose = (selected: File | null) => {
    setFile(selected)
    setResult(null)
    if (!selected) return
    if (selected.size > MAX_BYTES) {
      setResult({ error: 'El archivo debe pesar menos de 3,5 MB.' })
      return
    }
    send(selected, false)
  }

  const ready = Boolean(file && result?.total && !result.errors?.length)

  return (
    <div className='grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]'>
      <Panel title='1. Plantilla'>
        <p className='m-0 text-(--text-secondary)'>{note}</p>
        <p className='m-0 text-(--text-secondary)'>
          Obligatorias: {columns.filter((c) => c.required).map((c) => c.key).join(', ')}.
        </p>
        <button type='button' onClick={download} disabled={pending} className='nerv-btn nerv-btn--sm'>
          Descargar plantilla
        </button>
      </Panel>

      <div className={column}>
        <Panel title='2. Subir y revisar'>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='archivo'>Archivo de {label.toLowerCase()} (.xlsx)</Label>
            <Input
              id='archivo'
              type='file'
              accept='.xlsx'
              disabled={pending}
              // Cleared on pick, so the same file can be chosen again after fixing it
              onClick={(e) => (e.currentTarget.value = '')}
              onChange={(e) => choose(e.target.files?.[0] ?? null)}
            />
          </div>
          {pending && <p role='status' className='m-0'>Procesando...</p>}
          <FormError>{result?.error}</FormError>
        </Panel>

        {result?.imported !== undefined && (
          <Panel title='Listo'>
            <p role='status' className='m-0 font-semibold text-(--signal-ink)'>
              Se importaron {result.imported} registros.
            </p>
          </Panel>
        )}

        {result?.total !== undefined && (
          <Panel title='3. Confirmar'>
            <p className='m-0'>
              <strong>{result.total}</strong> nuevos para importar
              {result.skipped?.length ? `, ${result.skipped.length} omitidos` : ''}
              {result.errors?.length ? `, ${result.errors.length} errores` : ''}.
            </p>
            <List title='Errores (corrígelos y vuelve a subir el archivo)' items={result.errors} />
            <List title='Se omiten' items={result.skipped} />
            <List title='Aviso' items={result.warnings} />
            <List title='Primeros registros' items={result.preview} />
            <button
              type='button'
              disabled={!ready || pending}
              onClick={() => file && send(file, true)}
              className='nerv-btn nerv-btn--brand self-start'>
              Importar {result.total}
            </button>
          </Panel>
        )}
      </div>
    </div>
  )
}
