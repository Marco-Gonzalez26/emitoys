'use client'

import { useEffect, useState } from 'react'
import {
  hasPushSubscription,
  removePushSubscription,
  savePushSubscription
} from '../actions/push'

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

type State = 'loading' | 'off' | 'on' | 'unsupported'

function toBytes(base64: string) {
  const raw = atob(base64.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

async function currentState(): Promise<State> {
  // On iPhone these only exist once the site is on the home screen
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return 'unsupported'
  }
  const registration = await navigator.serviceWorker.getRegistration()
  const subscription = await registration?.pushManager.getSubscription()
  if (!subscription) return 'off'
  return (await hasPushSubscription(subscription.endpoint)) ? 'on' : 'off'
}

export function PushToggle() {
  const [state, setState] = useState<State>('loading')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    currentState()
      .then(setState)
      .catch(() => setState('off'))
  }, [])

  if (!PUBLIC_KEY || state === 'loading') return null

  const enable = async () => {
    if ((await Notification.requestPermission()) !== 'granted') {
      setError('Tu navegador bloqueó las notificaciones. Actívalas en sus ajustes.')
      return
    }
    await navigator.serviceWorker.register('/sw.js')
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(PUBLIC_KEY)
    })
    const result = await savePushSubscription(subscription.toJSON())
    if (result.error) setError(result.error)
    else setState('on')
  }

  const disable = async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    const subscription = await registration?.pushManager.getSubscription()
    if (subscription) {
      await removePushSubscription(subscription.endpoint)
      await subscription.unsubscribe()
    }
    setState('off')
  }

  const run = async (action: () => Promise<void>) => {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      console.error(err)
      setError('No se pudo cambiar el ajuste.')
    }
    setBusy(false)
  }

  if (state === 'unsupported') {
    return (
      <p className='m-0 text-sm text-(--text-secondary)'>
        Para recibir avisos en iPhone, añade esta página a tu pantalla de inicio
        y ábrela desde ahí.
      </p>
    )
  }

  return (
    <div className='flex flex-col items-start gap-2'>
      <button
        type='button'
        disabled={busy}
        onClick={() => run(state === 'on' ? disable : enable)}
        className={`nerv-btn nerv-btn--sm ${state === 'on' ? '' : 'nerv-btn--brand'}`}>
        {state === 'on' ? 'Desactivar avisos' : 'Activar avisos de mis órdenes'}
      </button>
      {error && (
        <p role='alert' className='m-0 text-sm font-semibold text-(--alert-ink)'>
          {error}
        </p>
      )}
    </div>
  )
}
