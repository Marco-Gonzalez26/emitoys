import { createClient } from '@/shared/lib/supabase/server'
import { verifyAdmin } from '@/shared/lib/auth'
import { cookies } from 'next/headers'
import { Navbar } from '@/shared/components/layout/Navbar'
import { Footer } from '@/shared/components/layout/Footer'
import { getConfiguracion } from '@/features/settings/actions/settings'
import { TooltipProvider } from '@/shared/components/ui/tooltip'

export default async function StoreLayout({
  children
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const [{ data: brands }, config, isAdmin, { data: auth }] = await Promise.all([
    supabase
      .from('marcas')
      .select('id, nombre, slug, color_hex, logo_url')
      .order('nombre'),
    getConfiguracion(),
    verifyAdmin(supabase),
    supabase.auth.getClaims()
  ])

  return (
    <TooltipProvider>
      <>
        <Navbar
          brands={brands ?? []}
          isAdmin={isAdmin}
          isLoggedIn={Boolean(auth?.claims)}
        />
        <main className='min-h-screen '>
          <div className='fixed bottom-0 left-0 right-0 top-0 bg-[radial-gradient(circle_500px_at_50%_200px,color-mix(in_srgb,var(--brand)_7%,transparent),transparent)] -z-50'></div>
          {children}
        </main>
        <Footer config={config} />
      </>
    </TooltipProvider>
  )
}
