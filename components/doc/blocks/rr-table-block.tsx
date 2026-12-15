'use client'

import { Plus, X } from 'lucide-react'
import { useStore } from '@/lib/store'
import { uid } from '@/lib/sample-data'
import type { Direction, RRRow, RRTableBlock } from '@/lib/types'
import { cn } from '@/lib/utils'

export function computeRow(row: RRRow, direction: Direction) {
  const entry = Number.parseFloat(row.entry)
  const stop = Number.parseFloat(row.stop)
  const target = Number.parseFloat(row.target)
  const risk = Number.parseFloat(row.risk)
  if ([entry, stop, target].some(Number.isNaN)) return { rr: null, valid: false, risk: risk || 0 }
  const stopDist = direction === 'short' ? stop - entry : entry - stop
  const targetDist = direction === 'short' ? entry - target : target - entry
  const valid = stopDist > 0 && targetDist > 0
  return { rr: valid ? targetDist / stopDist : null, valid, risk: Number.isNaN(risk) ? 0 : risk }
}

const columns = [
  { key: 'leg', label: 'Leg', align: 'left' },
  { key: 'entry', label: 'Entry', align: 'right' },
  { key: 'stop', label: 'Stop Loss', align: 'right' },
  { key: 'target', label: 'Target', align: 'right' },
  { key: 'risk', label: 'Risk %', align: 'right' },
] as const

export function RRTableBlockView({ block }: { block: RRTableBlock }) {
  const { mode, updateBlock, setFocusedBlock } = useStore()
  const editable = mode === 'edit'

  const setRows = (rows: RRRow[]) => updateBlock<RRTableBlock>(block.id, { rows })
  const updateCell = (id: string, key: keyof RRRow, value: string) =>
    setRows(block.rows.map((r) => (r.id === id ? { ...r, [key]: value } : r)))

  const computed = block.rows.map((r) => computeRow(r, block.direction))
  const totalRisk = computed.reduce((s, c) => s + c.risk, 0)
  const weighted = computed.reduce(
    (s, c) => (c.rr !== null ? { rr: s.rr + c.rr * c.risk, w: s.w + c.risk } : s),
    { rr: 0, w: 0 },
  )
  const blended = weighted.w > 0 ? weighted.rr / weighted.w : null
  const potential = computed.reduce((s, c) => s + (c.rr ?? 0) * c.risk, 0)

  return (
    <section
      className="my-2 overflow-hidden rounded-lg border border-border bg-card"
      onFocus={() => setFocusedBlock(block.id)}
      aria-label="Position scaling and risk table"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="text-sm font-semibold text-foreground">
          Scaling plan
        </span>
        <div
          className="flex rounded-md border border-border p-0.5 text-xs font-medium"
          role="radiogroup"
          aria-label="Trade direction"
        >
          {(['long', 'short'] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={block.direction === d}
              disabled={!editable}
              onClick={() => updateBlock<RRTableBlock>(block.id, { direction: d })}
              className={cn(
                'rounded px-2.5 py-0.5 capitalize transition-colors',
                block.direction === d
                  ? d === 'long'
                    ? 'bg-profit-soft text-profit'
                    : 'bg-loss-soft text-loss'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="bg-muted/60 text-xs text-muted-foreground">
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    'border-b border-border px-3 py-2 font-medium',
                    c.align === 'right' ? 'text-right' : 'text-left',
                  )}
                >
                  {c.label}
                </th>
              ))}
              <th scope="col" className="border-b border-border px-3 py-2 text-right font-medium">
                R:R
              </th>
              {editable && <th className="w-8 border-b border-border" aria-label="Actions" />}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, i) => {
              const c = computed[i]
              return (
                <tr key={row.id} className="group border-b border-border last:border-b-0">
                  {columns.map((col) => (
                    <td key={col.key} className="border-r border-border p-0 last:border-r-0">
                      <input
                        value={row[col.key]}
                        readOnly={!editable}
                        inputMode={col.key === 'leg' ? 'text' : 'decimal'}
                        aria-label={`${row.leg} ${col.label}`}
                        onChange={(e) => updateCell(row.id, col.key, e.target.value)}
                        className={cn(
                          'w-full bg-transparent px-3 py-2 outline-none focus:bg-muted/60',
                          col.align === 'right' ? 'text-right font-mono tabular-nums' : 'font-medium',
                          col.key === 'stop' && 'text-loss',
                          col.key === 'target' && 'text-profit',
                        )}
                      />
                    </td>
                  ))}
                  <td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {c.rr !== null ? (
                      <span className={cn('font-semibold', c.rr >= 2 ? 'text-profit' : 'text-foreground')}>
                        1 : {c.rr.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-xs text-loss">Invalid</span>
                    )}
                  </td>
                  {editable && (
                    <td className="px-1 text-center">
                      <button
                        type="button"
                        onClick={() => setRows(block.rows.filter((r) => r.id !== row.id))}
                        aria-label={`Remove ${row.leg}`}
                        className="rounded p-1 text-muted-foreground opacity-0 hover:bg-muted hover:text-loss focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X className="size-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-border bg-muted/40 text-xs">
              <td className="px-3 py-2.5 font-medium text-muted-foreground" colSpan={4}>
                {editable ? (
                  <button
                    type="button"
                    onClick={() =>
                      setRows([
                        ...block.rows,
                        {
                          id: uid('r'),
                          leg: `Leg ${block.rows.length + 1}`,
                          entry: '',
                          stop: '',
                          target: '',
                          risk: '0.1',
                        },
                      ])
                    }
                    className="flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Plus className="size-3.5" />
                    Add leg
                  </button>
                ) : (
                  'Blended position'
                )}
              </td>
              <td
                className={cn(
                  'px-3 py-2.5 text-right font-mono tabular-nums font-semibold',
                  totalRisk > 1 ? 'text-loss' : 'text-foreground',
                )}
              >
                {totalRisk.toFixed(2)}%
              </td>
              <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-profit whitespace-nowrap">
                {blended !== null ? `1 : ${blended.toFixed(2)}` : '—'}
              </td>
              {editable && <td />}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span>
          Max loss <span className="font-mono font-semibold text-loss">-{totalRisk.toFixed(2)}%</span>
        </span>
        <span>
          Potential <span className="font-mono font-semibold text-profit">+{potential.toFixed(2)}%</span>
        </span>
        {totalRisk > 1 && <span className="text-loss">Exceeds 1% per-setup risk cap</span>}
      </div>
    </section>
  )
}
