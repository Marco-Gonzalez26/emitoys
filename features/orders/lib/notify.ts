import type { SupabaseClient } from '@supabase/supabase-js'
import { money, receiptNumber } from '@/shared/lib/format'
import { isMailConfigured, sendMail } from '@/shared/lib/mail'
import { sendPush } from '@/shared/lib/push'
import { loadReceipt } from '@/shared/lib/receipt/loadReceipt'
import { renderReceipt } from '@/shared/lib/receipt/renderReceipt'
import { SITE_NAME, SITE_URL } from '@/shared/lib/site'
import { COUNTED_STATUSES, tierFor } from '@/shared/lib/tiers'
import type { OrderStatus, Tier } from '@/shared/types'

export type OrderEvent = 'registrada' | OrderStatus

const MESSAGES: Record<OrderEvent, string> = {
  registrada: 'Registramos tu orden.',
  pendiente: 'Tu orden está pendiente.',
  confirmada: 'Confirmamos tu orden.',
  enviada: 'Tu orden va en camino.',
  entregada: 'Tu orden fue entregada. ¡Gracias por tu compra!',
  cancelada: 'Tu orden fue cancelada.'
}

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  )

function emailBody(name: string, lines: string[], link: { url: string; label: string }) {
  const all = [`Hola ${name},`, ...lines]
  return {
    text: [...all, `${link.label}: ${link.url}`, SITE_NAME].join('\n\n'),
    html:
      `<p><img src="${SITE_URL}/logo.png" alt="${SITE_NAME}" width="80" height="80"></p>` +
      all.map((line) => `<p>${escapeHtml(line)}</p>`).join('') +
      `<p><a href="${escapeHtml(link.url)}">${escapeHtml(link.label)}</a></p>` +
      `<p>${SITE_NAME}</p>`
  }
}

/**
 * Tells the buyer about their order by email and push. Never throws: a failed
 * notification must not undo a sale. Returns whether the email went out.
 */
export async function notifyOrder(
  supabase: SupabaseClient,
  orderId: string,
  event: OrderEvent
): Promise<boolean> {
  try {
    const { data: order, error } = await supabase
      .from('ordenes')
      .select(
        'numero, cliente_id, comprador_nombre, comprador_correo, token_publico, costo_total'
      )
      .eq('id', orderId)
      .single()
    if (error) throw error

    const number = receiptNumber(order.numero)
    const link = `${SITE_URL}/nota/${order.token_publico}`
    const title = `${SITE_NAME}: orden ${number}`

    const mail = async () => {
      if (!order.comprador_correo || !isMailConfigured()) return false

      // The PDF goes with the registration only; later emails link to it
      let attachments
      if (event === 'registrada') {
        const receipt = await loadReceipt(supabase, order.token_publico)
        if (receipt) {
          attachments = [
            { filename: `${number}.pdf`, content: await renderReceipt(receipt) }
          ]
        }
      }

      await sendMail({
        to: order.comprador_correo,
        subject: title,
        attachments,
        ...emailBody(
          order.comprador_nombre,
          [MESSAGES[event], `Total: ${money(order.costo_total)}`],
          { url: link, label: 'Ver tu nota de venta' }
        )
      })
      return true
    }

    const push = async () => {
      if (!order.cliente_id) return
      await sendPush(supabase, order.cliente_id, {
        title,
        body: MESSAGES[event],
        url: `/perfil/ordenes/${orderId}`
      })
    }

    const [mailed, pushed] = await Promise.allSettled([mail(), push()])
    if (mailed.status === 'rejected') console.error('Mail error:', mailed.reason)
    if (pushed.status === 'rejected') console.error('Push error:', pushed.reason)
    return mailed.status === 'fulfilled' && mailed.value
  } catch (err) {
    console.error('Notification error:', err)
    return false
  }
}

/** Call after an order starts counting: announces a new customer level. */
export async function notifyLevelUp(supabase: SupabaseClient, orderId: string) {
  try {
    const { data: order } = await supabase
      .from('ordenes')
      .select('cliente_id, comprador_nombre, comprador_correo')
      .eq('id', orderId)
      .single()
    if (!order?.cliente_id) return

    const [{ count }, { data: tiers }] = await Promise.all([
      supabase
        .from('ordenes')
        .select('id', { count: 'exact', head: true })
        .eq('cliente_id', order.cliente_id)
        .in('estado', COUNTED_STATUSES),
      supabase.from('niveles').select('codigo, nombre, min_ordenes, beneficios')
    ])
    if (!count || !tiers) return

    const level = tierFor(count, tiers as Tier[]).current
    const previous = tierFor(count - 1, tiers as Tier[]).current
    if (!level || level.codigo === previous?.codigo) return

    const body = `¡Subiste al nivel ${level.nombre}!`
    const results = await Promise.allSettled([
      sendPush(supabase, order.cliente_id, {
        title: SITE_NAME,
        body,
        url: '/perfil'
      }),
      order.comprador_correo && isMailConfigured()
        ? sendMail({
            to: order.comprador_correo,
            subject: `${SITE_NAME}: ${body}`,
            ...emailBody(
              order.comprador_nombre,
              [body, level.beneficios].filter(Boolean),
              { url: `${SITE_URL}/perfil`, label: 'Ver mi cuenta' }
            )
          })
        : Promise.resolve()
    ])
    for (const result of results) {
      if (result.status === 'rejected') console.error('Level up error:', result.reason)
    }
  } catch (err) {
    console.error('Level up error:', err)
  }
}
