'use client'

import { useState } from 'react'
import { column, Panel } from '@/shared/components/admin/AdminUI'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { Label } from '@/shared/components/ui/label'
import { updateConfiguracion } from '../actions/settings'
import type { Configuracion } from '@/shared/types'
import { useRouter } from 'next/navigation'

export function ConfigForm({ config }: { config: Configuracion }) {
  const [form, setForm] = useState<Configuracion>(config)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const router = useRouter()
  const handleChange = (key: keyof Configuracion, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async () => {
    setSaving(true)
    await updateConfiguracion(form)
    setSaving(false)
    setSuccess(true)
    setTimeout(() => setSuccess(false), 3000)
    router.refresh()
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='grid items-start gap-6 lg:grid-cols-2'>
        <div className={column}>
        <Panel title='Contacto'>
          <div className='flex flex-col gap-1.5'>
            <Label>WhatsApp</Label>
            <Input
              placeholder='+593999999999'
              value={form.whatsapp}
              onChange={(e) => handleChange('whatsapp', e.target.value)}
            />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label>Correo</Label>
            <Input
              placeholder='contacto@emitoys.com'
              value={form.correo}
              onChange={(e) => handleChange('correo', e.target.value)}
            />
          </div>
        </Panel>
        <Panel title='Nota de venta'>
          <p className='m-0 text-xs text-(--text-secondary)'>
            Aparecen en el encabezado del comprobante, junto al WhatsApp y el
            correo de arriba. Son visibles para cualquiera.
          </p>
          {(
            [
              ['negocio_nombre', 'Nombre del negocio', 'EmiToys'],
              ['negocio_identificacion', 'RUC o cédula', 'RUC 0000000000001'],
              ['negocio_direccion', 'Dirección', 'Ciudad, calle principal']
            ] as const
          ).map(([key, label, placeholder]) => (
            <div key={key} className='flex flex-col gap-1.5'>
              <Label htmlFor={key}>{label}</Label>
              <Input
                id={key}
                placeholder={placeholder}
                value={form[key] ?? ''}
                onChange={(e) => handleChange(key, e.target.value)}
              />
            </div>
          ))}
        </Panel>
        </div>
        <Panel title='Redes sociales'>
          <div className='flex flex-col gap-1.5'>
            <Label>Instagram</Label>
            <Input
              placeholder='https://instagram.com/emitoys'
              value={form.instagram}
              onChange={(e) => handleChange('instagram', e.target.value)}
            />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label>TikTok</Label>
            <Input
              placeholder='https://tiktok.com/@emitoys'
              value={form.tiktok}
              onChange={(e) => handleChange('tiktok', e.target.value)}
            />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label>Facebook</Label>
            <Input
              placeholder='https://facebook.com/emitoys'
              value={form.facebook}
              onChange={(e) => handleChange('facebook', e.target.value)}
            />
          </div>
        </Panel>
        <Panel title='Páginas' className='lg:col-span-2'>
          <div className='flex flex-col gap-1.5'>
            <Label>Comunidad</Label>
            <Textarea
              placeholder='Información sobre la comunidad...'
              rows={6}
              value={form.comunidad_contenido}
              onChange={(e) =>
                handleChange('comunidad_contenido', e.target.value)
              }
            />
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label>Envíos</Label>
            <Textarea
              placeholder='Información sobre envíos...'
              rows={6}
              value={form.envios_contenido}
              onChange={(e) => handleChange('envios_contenido', e.target.value)}
            />
          </div>
        </Panel>
      </div>

      <div className='flex items-center gap-4'>
        <button
          type='button'
          onClick={handleSubmit}
          disabled={saving}
          className='nerv-btn nerv-btn--brand'>
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>
        {success && (
          <span role='status' className='text-sm font-semibold text-(--signal-ink)'>
            ¡Guardado correctamente!
          </span>
        )}
      </div>
    </div>
  )
}
