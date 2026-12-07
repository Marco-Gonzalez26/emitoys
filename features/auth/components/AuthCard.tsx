import Link from 'next/link'
import type { ReactNode } from 'react'
import { NervHead, NervPanel } from '@/shared/components/ui/NervPanel'

export function AuthCard({
  title,
  children
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className='min-h-screen flex items-center justify-center bg-(--bg) px-6 py-10'>
      <div className='flex w-full max-w-md flex-col items-center gap-8'>
        <Link
          href='/'
          className='font-[family-name:var(--font-garage)] text-4xl tracking-[-0.01em] uppercase no-underline'>
          <span className='text-(--brand-ink)'>EMI</span>
          <span className='text-(--text-primary)'>TOYS</span>
        </Link>

        <NervPanel cut={18} className='w-full'>
          <NervHead label='Acceso // Cuenta' />
          <div className='flex flex-col items-center p-8'>
            <h1 className='m-0 mb-6 text-center text-xl font-extrabold tracking-tight text-(--text-primary)'>
              {title}
            </h1>
            {children}
          </div>
        </NervPanel>

        <p className='text-xs text-(--text-secondary)'>
          © {new Date().getFullYear()} EmiToys
        </p>
      </div>
    </div>
  )
}
