'use client'

import { useState } from 'react'
import { ChevronsUpDownIcon } from 'lucide-react'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList
} from '@/shared/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/shared/components/ui/popover'
import type { ProductOption } from '../actions/orders'
import { money } from '../status'

/** Lowercase without accents, so "peugeot" also finds "Peugeót". */
const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function ProductPicker({
  id,
  products,
  value,
  onChange
}: {
  id: string
  products: ProductOption[]
  value: string
  onChange: (product: ProductOption) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = products.find((p) => p.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type='button'
          className='flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-(--border) bg-(--bg) px-2 text-left text-sm text-(--text-primary)'>
          <span className={`truncate ${selected ? '' : 'text-(--text-secondary)'}`}>
            {selected ? selected.nombre : 'Buscar producto...'}
          </span>
          <ChevronsUpDownIcon className='size-4 shrink-0 text-(--text-secondary)' />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='w-(--radix-popover-trigger-width) min-w-72 gap-0 p-0'>
        <Command
          filter={(_, search, keywords) =>
            plain(keywords?.join(' ') ?? '').includes(plain(search)) ? 1 : 0
          }>
          <CommandInput placeholder='Escribe el nombre...' />
          <CommandList>
            <CommandEmpty>No hay productos con stock que coincidan.</CommandEmpty>
            {products.map((product) => (
              <CommandItem
                key={product.id}
                value={product.id}
                keywords={[product.nombre]}
                onSelect={() => {
                  onChange(product)
                  setOpen(false)
                }}>
                <span className='flex-1'>{product.nombre}</span>
                <span className='shrink-0 text-xs text-(--text-secondary)'>
                  {money(product.precio)} · stock {product.stock}
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
