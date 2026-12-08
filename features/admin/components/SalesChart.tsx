/**
 * Single-series column chart. Hovering or focusing a column shows its value;
 * the hidden table carries the same data for screen readers.
 */
export function SalesChart({
  data,
  format
}: {
  data: { label: string; short: string; value: number }[]
  format: (value: number) => string
}) {
  const highest = Math.max(...data.map((d) => d.value), 0)

  // Round the top of the axis up to 1, 2 or 5 × a power of ten
  const power = 10 ** Math.floor(Math.log10(highest || 1))
  const top = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= highest) || 1
  const ticks = [top, top / 2, 0]

  return (
    <figure className='m-0'>
      <div aria-hidden='true' className='flex gap-3'>
        <div className='flex h-56 flex-col justify-between text-right text-xs text-(--text-secondary) tabular-nums'>
          {ticks.map((tick) => (
            <span key={tick} className='leading-none'>
              {format(tick)}
            </span>
          ))}
        </div>

        <div className='min-w-0 flex-1'>
          <div className='relative h-56'>
            <div className='absolute inset-0 flex flex-col justify-between'>
              {ticks.map((tick) => (
                <span key={tick} className='block h-px bg-(--border)' />
              ))}
            </div>
            <div className='relative flex h-full'>
              {data.map((point, i) => (
                <div
                  key={point.label}
                  tabIndex={-1}
                  className='group relative flex h-full flex-1 items-end justify-center hover:bg-(--surface-2)/50'>
                  <div
                    className='w-6 rounded-t-[4px] bg-(--brand) transition-opacity duration-200 group-hover:opacity-80'
                    style={{ height: `${(point.value / top) * 100}%` }}
                  />
                  {/* Only the current month is labelled; the rest on hover */}
                  <span
                    className={`pointer-events-none absolute z-10 mb-2 whitespace-nowrap border-2 border-(--edge) bg-(--bg) px-2 py-1 text-xs font-semibold text-(--text-primary) ${
                      i === data.length - 1 ? '' : 'hidden group-hover:block group-focus:block'
                    }`}
                    style={{ bottom: `${(point.value / top) * 100}%` }}>
                    {format(point.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className='mt-2 flex text-xs text-(--text-secondary)'>
            {data.map((point) => (
              <span key={point.label} className='flex-1 text-center capitalize'>
                {point.short}
              </span>
            ))}
          </div>
        </div>
      </div>

      <table className='sr-only'>
        <caption>Ventas por mes</caption>
        <tbody>
          {data.map((point) => (
            <tr key={point.label}>
              <th scope='row'>{point.label}</th>
              <td>{format(point.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
