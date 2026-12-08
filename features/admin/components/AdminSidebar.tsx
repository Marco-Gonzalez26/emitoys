'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Package, Tag, LogOut, Home, Settings, MessageSquareQuote, ShoppingCart, Medal, FileSpreadsheet } from 'lucide-react'
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroupContent,
  SidebarGroup
} from '@/shared/components/ui/sidebar'
import { Button } from '@/shared/components/ui/button'
import Image from 'next/image'

const NAV_ITEMS = [
  {
    label: 'Ir a la pagina web',
    href: '/',
    icon: Home
  },

  {
    label: 'Dashboard',
    href: '/admin/dashboard',
    icon: LayoutDashboard
  },
  {
    label: 'Órdenes',
    href: '/admin/dashboard/ordenes',
    icon: ShoppingCart
  },
  {
    label: 'Niveles',
    href: '/admin/dashboard/niveles',
    icon: Medal
  },
  {
    label: 'Productos',
    href: '/admin/dashboard/productos',
    icon: Package
  },
  {
    label: 'Marcas',
    href: '/admin/dashboard/marcas',
    icon: Tag
  },
  {
    label: 'Testimonios',
    href: '/admin/dashboard/testimonios',
    icon: MessageSquareQuote
  },
  {
    label: 'Importar',
    href: '/admin/dashboard/importar',
    icon: FileSpreadsheet
  },
  {
    label: 'Configuración',
    href: '/admin/dashboard/configuracion',
    icon: Settings
  }
]

interface AdminSidebarProps {
  userName: string
  logoutAction: () => Promise<void>
}

export function AdminSidebar({ userName, logoutAction }: AdminSidebarProps) {
  const pathname = usePathname()
  return (
    <Sidebar collapsible='icon'>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={pathname === '/admin/dashboard'}
              size='lg'>
              <Link
                href='/'
                className='flex items-center gap-2 no-underline px-2 py-2'>
                <Image src='/logo.png' alt='Logo' width={45} height={45} />
                <span className='text-[10px] font-semibold tracking-widest uppercase text-(--text-secondary) bg-(--surface-2) px-2 py-0.5 rounded-full'>
                  Admin
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={
                      pathname === item.href
                    }
                    size='default'
                    tooltip={item.label}>
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className='flex items-center gap-3 px-2 py-1'>
          <div className='w-8 h-8 rounded-full bg-[var(--brand)] flex items-center justify-center text-[var(--brand-on)] text-xs font-bold shrink-0'>
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className='flex-1 min-w-0 group-data-[collapsible=icon]:hidden'>
            <p className='text-sm font-semibold text-[var(--text-primary)] truncate m-0'>
              {userName}
            </p>
          </div>
        </div>
        <form action={logoutAction}>
          <Button
            type='submit'
            variant='ghost'
            className='w-full justify-start gap-3 text-[var(--text-secondary)] hover:text-red-500 hover:bg-red-50 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2'>
            <LogOut className='w-5 h-5 shrink-0' />
            <span className='group-data-[collapsible=icon]:hidden'>
              Cerrar sesión
            </span>
          </Button>
        </form>
      </SidebarFooter>
    </Sidebar>
  )
}
