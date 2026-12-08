import { BrandsTable } from '@/features/admin/components/BrandsTable'
import { getBrands } from '@/features/brand/actions/brands'
export default async function MarcasPage() {
  const brands = await getBrands()
  return <BrandsTable initialBrands={brands ?? []} />
}
