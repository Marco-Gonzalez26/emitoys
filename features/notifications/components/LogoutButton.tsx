'use client'

import { useTransition } from 'react'
import { removePushSubscription } from '../actions/push'

/** Stops this browser's alerts before signing out, so the next person gets none. */
export function LogoutButton({ logout }: { logout: () => Promise<unknown> }) {
  const [pending, startTransition] = useTransition()

  const signOut = () =>
    startTransition(async () => {
      try {
        const registration = await navigator.serviceWorker?.getRegistration()
        const subscription = await registration?.pushManager?.getSubscription()
        if (subscription) {
          await removePushSubscription(subscription.endpoint)
          await subscription.unsubscribe()
        }
      } catch (err) {
        console.error('Could not remove push subscription:', err)
      }
      await logout()
    })

  return (
    <button type='button' onClick={signOut} disabled={pending} className='nerv-btn nerv-btn--sm'>
      {pending ? 'Saliendo...' : 'Cerrar sesión'}
    </button>
  )
}
