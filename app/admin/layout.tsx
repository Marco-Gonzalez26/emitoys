import { createClient } from '@/shared/lib/supabase/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { TooltipProvider } from '@/shared/components/ui/tooltip'
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/shared/components/ui/sidebar'
import { AdminSidebar } from '@/features/admin/components/AdminSidebar'
import { logout } from '@/features/auth/actions/auth'

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data } = await supabase.auth.getClaims()

  if (!data?.claims) {
    redirect('/iniciar-sesion')
  }

  const { data: profile } = await supabase
    .from('usuarios')
    .select('nombre, tipo_usuario')
    .eq('id', data.claims.sub)
    .single()

  if (profile?.tipo_usuario !== 'admin') {
    redirect('/')
  }

  return (
    <TooltipProvider>
      <SidebarProvider>
        <AdminSidebar userName={profile?.nombre ?? 'Admin'} logoutAction={logout} />
        <SidebarInset>
          <header className='flex h-12 items-center border-b border-[var(--border)] bg-[var(--bg)] px-4 md:px-6'>
            <SidebarTrigger className='text-[var(--text-secondary)] hover:text-[var(--text-primary)]' />
          </header>
          <main className='flex-1 p-4 md:p-8 bg-[var(--bg)]'>
            <div className='mx-auto w-full max-w-6xl'>{children}</div>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
