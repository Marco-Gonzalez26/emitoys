import { Panel } from '@/shared/components/admin/AdminUI'

/** Horizontal bars: enough for these figures without a chart library. */
export function BarList({
  title,
  rows,
  format = String,
  empty
}: {
  title: string
  rows: { label: string; value: number }[]
  format?: (value: number) => string
  empty: string
}) {
  const max = Math.max(...rows.map((r) => r.value), 0)

  return (
    <Panel title={title} bodyClassName='gap-3'>
      {max === 0 ? (
        <p className='m-0 text-(--text-secondary)'>{empty}</p>
      ) : (
        rows.map((row) => (
          <div key={row.label} className='flex flex-col gap-1'>
            <div className='flex justify-between gap-4'>
              <span className='truncate' title={row.label}>
                {row.label}
              </span>
              <span className='font-semibold tabular-nums'>{format(row.value)}</span>
            </div>
            <div aria-hidden='true' className='h-2 bg-(--surface-2)'>
              <div
                className='h-full rounded-r-[4px] bg-(--brand)'
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </div>
          </div>
        ))
      )}
    </Panel>
  )
}
