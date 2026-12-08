export function buildWhatsAppUrl(phoneNumber: string, productName: string, scale: string, price: number): string {
  const msg = encodeURIComponent(
    `Hola! Me interesa: ${productName} (${scale}) — $${price.toFixed(2)}. ¿Está disponible?`
  )
  return `https://wa.me/${phoneNumber}?text=${msg}`
}

/** Without a phone, WhatsApp lets the sender pick the chat. */
export function buildReceiptShareUrl(
  phone: string | null,
  receipt: string,
  link: string
): string {
  // Ecuadorian numbers are typed as 09XXXXXXXX; wa.me needs 5939XXXXXXXX
  const number = (phone ?? '').replace(/\D/g, '').replace(/^0/, '593')
  const msg = encodeURIComponent(
    `Hola! Aquí está tu nota de venta ${receipt}: ${link}`
  )
  return `https://wa.me/${number}?text=${msg}`
}
