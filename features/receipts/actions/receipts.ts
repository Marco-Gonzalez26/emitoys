'use server'

import { cookies } from 'next/headers'
import { z } from 'zod'
import { createClient } from '@/shared/lib/supabase/server'
import { receiptNumber } from '@/shared/lib/format'
import { loadReceipt } from '@/shared/lib/receipt/loadReceipt'
import { renderReceipt } from '@/shared/lib/receipt/renderReceipt'
import type { Receipt } from '@/shared/types'

export async function getReceipt(token: string): Promise<Receipt | null> {
  if (!z.uuid().safeParse(token).success) return null
  return loadReceipt(createClient(await cookies()), token)
}

export async function downloadReceipt(token: string) {
  const receipt = await getReceipt(token)
  if (!receipt) return { error: 'No se encontró la nota de venta.' }

  const pdf = await renderReceipt(receipt)
  return {
    filename: `${receiptNumber(receipt.numero)}.pdf`,
    base64: pdf.toString('base64')
  }
}
