'use client'

import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useStore } from '@/lib/store'
import type { SetupCardBlock, SetupStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const statuses: SetupStatus[] = ['Planned', 'Active', 'Closed']

const fields = [
  { key: 'instrument', label: 'Instrument' },
  { key: 'timeframe', label: 'Timeframe' },
  { key: 'session', label: 'Session' },
] as const

export function SetupCardBlockView({ block }: { block: SetupCardBlock }) {
  const { mode, updateBlock, setFocusedBlock } = useStore()
  const editable = mode === 'edit'
  const update = (patch: Partial<SetupCardBlock>) =>
    updateBlock<SetupCardBlock>(block.id, patch)
  const short = block.bias === 'short'

  return (
    <section
      className="my-3 rounded-lg border border-border bg-card"
      onFocus={() => setFocusedBlock(block.id)}
      aria-label="Trade setup card"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Trade Setup
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!editable}
            onClick={() => update({ bias: short ? 'long' : 'short' })}
            aria-label={`Bias: ${block.bias}. Toggle direction`}
            className={cn(
              'flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize',
              short ? 'bg-loss-soft text-loss' : 'bg-profit-soft text-profit',
            )}
          >
            {short ? <ArrowDownRight className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
            {block.bias}
          </button>
          <label className="sr-only" htmlFor={`${block.id}-status`}>
            Status
          </label>
          <select
            id={`${block.id}-status`}
            value={block.status}
            disabled={!editable}
            onChange={(e) => update({ status: e.target.value as SetupStatus })}
            className="rounded-full border border-border bg-card px-2 py-0.5 text-xs font-medium text-foreground outline-none disabled:opacity-100"
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-3">
        {fields.map((f) => (
          <div
            key={f.key}
            className="flex flex-col gap-0.5 border-b border-border px-4 py-3 sm:border-r sm:last:border-r-0"
          >
            <dt className="text-xs text-muted-foreground">{f.label}</dt>
            <dd>
              <input
                value={block[f.key]}
                readOnly={!editable}
                aria-label={f.label}
                onChange={(e) => update({ [f.key]: e.target.value })}
                className="w-full bg-transparent text-sm font-medium text-foreground outline-none"
              />
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-0.5 px-4 py-3">
        <span className="text-xs text-muted-foreground">Invalidation</span>
        <input
          value={block.invalidation}
          readOnly={!editable}
          aria-label="Invalidation"
          placeholder="What kills this idea?"
          onChange={(e) => update({ invalidation: e.target.value })}
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
        />
      </div>
    </section>
  )
}
