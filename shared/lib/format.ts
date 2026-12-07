export const money = (value: number) => `$${Number(value).toFixed(2)}`

export const orderDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Guayaquil'
  })

export const receiptNumber = (numero: number) =>
  `NV-${String(numero).padStart(6, '0')}`
