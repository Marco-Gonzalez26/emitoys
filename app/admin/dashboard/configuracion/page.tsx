// app/admin/dashboard/configuracion/page.tsx
import { getConfiguracion } from '@/features/settings/actions/settings'
import { PageHeader } from '@/shared/components/admin/AdminUI'
import { ConfigForm } from '@/features/settings/components/ConfigForm'

export default async function ConfiguracionPage() {
  const config = await getConfiguracion()

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader title='Configuración' description='Datos de la tienda y textos de las páginas.' />
      <ConfigForm config={config} />
    </div>
  )
}
