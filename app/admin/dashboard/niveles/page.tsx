import { getTiers } from '@/features/tiers/actions/tiers'
import { TiersForm } from '@/features/tiers/components/TiersForm'

export default async function TiersPage() {
  const tiers = await getTiers()

  return (
    <div className='flex flex-col gap-6'>
      <div>
        <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
          Niveles de cliente
        </h1>
        <p className='mt-1 mb-0 text-sm text-(--text-secondary)'>
          Cuentan las órdenes confirmadas, enviadas y entregadas. Los beneficios
          se aplican a mano al registrar la venta.
        </p>
      </div>
      <TiersForm tiers={tiers} />
    </div>
  )
}
