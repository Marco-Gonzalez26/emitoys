import Link from 'next/link'
import { Importer } from '@/features/import/components/Importer'
import { IMPORT_TYPES, TEMPLATES, type ImportType } from '@/features/import/lib/templates'
import { PageHeader } from '@/shared/components/admin/AdminUI'

export default async function ImportPage({
  searchParams
}: {
  searchParams: Promise<{ tipo?: string }>
}) {
  const { tipo } = await searchParams
  const type = IMPORT_TYPES.includes(tipo as ImportType) ? (tipo as ImportType) : 'marcas'

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Importar desde Excel'
        description='Solo se crean registros nuevos: lo que ya existe no se modifica.'
      />
      <nav aria-label='Qué importar' className='flex flex-wrap gap-2'>
        {IMPORT_TYPES.map((option) => (
          <Link
            key={option}
            href={`/admin/dashboard/importar?tipo=${option}`}
            aria-current={option === type ? 'page' : undefined}
            className={`nerv-btn nerv-btn--sm ${option === type ? 'nerv-btn--brand' : ''}`}>
            {TEMPLATES[option].label}
          </Link>
        ))}
      </nav>
      <Importer key={type} type={type} />
    </div>
  )
}
