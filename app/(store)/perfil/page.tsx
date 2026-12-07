import { redirect } from 'next/navigation'
import { getCurrentUser, logout } from '@/features/auth/actions/auth'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'

export default async function ProfilePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/iniciar-sesion')

  return (
    <div className='mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10'>
      <NervPanel cut={18}>
        <NervHead label='Mi cuenta' />
        <div className='flex flex-col items-start gap-4 p-6'>
          <div>
            <h1 className='m-0 text-2xl font-extrabold tracking-tight text-(--text-primary)'>
              {user.nombre || 'Hola'}
            </h1>
            <p className='m-0 text-sm text-(--text-secondary)'>{user.email}</p>
          </div>
          <form action={logout}>
            <button type='submit' className='nerv-btn nerv-btn--sm'>
              Cerrar sesión
            </button>
          </form>
        </div>
      </NervPanel>
    </div>
  )
}
