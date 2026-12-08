export const money = (value: number) => `$${Number(value).toFixed(2)}`

export const orderDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Guayaquil'
  })

export const MODALITY_LABEL = {
  inmediata: 'Venta inmediata',
  preventa: 'Pre venta (reserva)'
}

/** Amounts as written on the sales note: $24,00 */
export const usd = (value: number) =>
  `$${Number(value).toFixed(2).replace('.', ',')}`

export const receiptDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-EC', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Guayaquil'
  })

/** PDFs only accept JPG and PNG, so Cloudinary converts and resizes. */
export const pdfImage = (url: string | null, width: number) => {
  if (!url) return null
  if (url.includes('/image/upload/')) {
    return url.replace('/image/upload/', `/image/upload/f_jpg,w_${width}/`)
  }
  return /\.(jpe?g|png)$/i.test(url) ? url : null
}

export const receiptNumber = (numero: number) =>
  `NV-${String(numero).padStart(6, '0')}`
