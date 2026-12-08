import { getTiers } from '@/features/tiers/actions/tiers'
import { PageHeader } from '@/shared/components/admin/AdminUI'
import { TiersForm } from '@/features/tiers/components/TiersForm'

export default async function TiersPage() {
  const tiers = await getTiers()

  return (
    <div className='flex flex-col gap-6'>
      <PageHeader
        title='Niveles de cliente'
        description='Cuentan las órdenes confirmadas, enviadas y entregadas. Los beneficios se aplican a mano al registrar la venta.'
      />
      <TiersForm tiers={tiers} />
    </div>
  )
}
