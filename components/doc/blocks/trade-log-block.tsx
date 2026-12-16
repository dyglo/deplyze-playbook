'use client'

import { NotebookPen, Plus, Trash2 } from 'lucide-react'
import { useStore } from '@/lib/store'
import { uid } from '@/lib/sample-data'
import type { Block, Direction, JournalTrade, TradeLogBlock } from '@/lib/types'
import { cn } from '@/lib/utils'

type Bucket = { count: number; avg: number | null }

export function journalStats(trades: JournalTrade[]) {
  const closed = trades
    .map((t) => ({ ...t, r: Number.parseFloat(t.result) }))
    .filter((t) => !Number.isNaN(t.r))
  const wins = closed.filter((t) => t.r > 0)
  const losses = closed.filter((t) => t.r < 0)
  const net = closed.reduce((s, t) => s + t.r, 0)
  const grossWin = wins.reduce((s, t) => s + t.r, 0)
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.r, 0))

  const bucket = (list: typeof closed): Bucket => ({
    count: list.length,
    avg: list.length ? list.reduce((s, t) => s + t.r, 0) / list.length : null,
  })
  const isFull = (t: JournalTrade) => t.rulesTotal > 0 && t.rulesMet >= t.rulesTotal

  let running = 0
  const equity = closed.map((t) => (running += t.r))

  return {
    total: trades.length,
    closed: closed.length,
    open: trades.length - closed.length,
    winRate: closed.length ? wins.length / closed.length : null,
    expectancy: closed.length ? net / closed.length : null,
    net,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : null,
    followed: bucket(closed.filter(isFull)),
    broken: bucket(closed.filter((t) => !isFull(t))),
    equity,
  }
}

function snapshotFromPlaybook(blocks: Block[]) {
  let rulesMet = 0
  let rulesTotal = 0
  let instrument = ''
  let direction: Direction | null = null
  for (const b of blocks) {
    if (b.type === 'checklist') {
      const filled = b.items.filter((i) => i.text.trim())
      rulesTotal += filled.length
      rulesMet += filled.filter((i) => i.checked).length
    }
    if (b.type === 'setup-card' && !instrument) {
      instrument = b.instrument
      direction = b.bias
    }
    if (b.type === 'rr-table' && !direction) direction = b.direction
  }
  return { rulesMet, rulesTotal, instrument, direction: direction ?? 'long' }
}

function todayISO() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function formatR(value: number | null, digits = 2) {
  if (value === null) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}R`
}

function toneOf(value: number | null) {
  if (value === null || value === 0) return 'text-foreground'
  return value > 0 ? 'text-profit' : 'text-loss'
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn('font-mono text-base font-semibold tabular-nums', tone ?? 'text-foreground')}>
        {value}
      </span>
    </div>
  )
}

function EquityCurve({ points }: { points: number[] }) {
  if (points.length < 2) {
    return (
      <p className="text-xs text-muted-foreground">
        Close two or more trades to plot the equity curve.
      </p>
    )
  }
  const series = [0, ...points]
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  const w = 240
  const h = 48
  const coords = series.map((v, i) => [
    (i / (series.length - 1)) * w,
    h - ((v - min) / span) * h,
  ])
  const zeroY = h - ((0 - min) / span) * h
  const last = series[series.length - 1]
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="h-12 w-full"
      role="img"
      aria-label={`Equity curve ending at ${formatR(last)}`}
    >
      <line x1={0} x2={w} y1={zeroY} y2={zeroY} className="stroke-border" strokeDasharray="3 3" />
      <polyline
        fill="none"
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className={last >= 0 ? 'stroke-profit' : 'stroke-loss'}
        points={coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
      />
    </svg>
  )
}

function EdgeInsight({
  followed,
  broken,
}: {
  followed: Bucket
  broken: Bucket
}) {
  let verdict = 'Log trades with and without every rule met to measure what your checklist is worth.'
  if (followed.avg !== null && broken.avg !== null) {
    const diff = followed.avg - broken.avg
    verdict =
      diff > 0
        ? `Following every rule is worth ${formatR(diff)} per trade. Skip setups with open rules.`
        : `Rule-breaking trades are performing better (${formatR(-diff)} per trade). Review whether these rules belong in the checklist.`
  }
  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="flex items-center gap-1.5 rounded-md bg-profit-soft px-2 py-1 text-profit">
          All rules met
          <span className="font-mono font-semibold tabular-nums">{formatR(followed.avg)}</span>
          <span className="opacity-70">avg · {followed.count}</span>
        </span>
        <span className="flex items-center gap-1.5 rounded-md bg-loss-soft px-2 py-1 text-loss">
          Rules skipped
          <span className="font-mono font-semibold tabular-nums">{formatR(broken.avg)}</span>
          <span className="opacity-70">avg · {broken.count}</span>
        </span>
      </div>
      <p className="text-pretty text-sm leading-relaxed text-foreground">{verdict}</p>
    </div>
  )
}

export function TradeLogBlockView({ block }: { block: TradeLogBlock }) {
  const { active, mode, updateBlock, setFocusedBlock } = useStore()
  const editable = mode === 'edit'
  const stats = journalStats(block.trades)
  const snapshot = snapshotFromPlaybook(active.blocks)

  const setTrades = (trades: JournalTrade[]) =>
    updateBlock<TradeLogBlock>(block.id, { trades })
  const patchTrade = (id: string, patch: Partial<JournalTrade>) =>
    setTrades(block.trades.map((t) => (t.id === id ? { ...t, ...patch } : t)))

  const logTrade = () => {
    const trade: JournalTrade = {
      id: uid('t'),
      date: todayISO(),
      instrument: snapshot.instrument,
      direction: snapshot.direction,
      result: '',
      rulesMet: snapshot.rulesMet,
      rulesTotal: snapshot.rulesTotal,
      note: '',
    }
    setTrades([...block.trades, trade])
    window.requestAnimationFrame(() => {
      document.getElementById(`journal-instrument-${trade.id}`)?.focus()
    })
  }

  const inputClass =
    'mt-1 w-full rounded-md border border-input bg-background px-2.5 py-2 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70'
  const labelClass = 'block text-xs font-medium text-muted-foreground'

  return (
    <section
      className="my-2 overflow-hidden rounded-lg border border-border bg-card"
      onFocus={() => setFocusedBlock(block.id)}
      aria-label="Execution journal"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">Execution journal</span>
          <span className="text-xs leading-relaxed text-muted-foreground">
            New trades start with today&apos;s date and this playbook&apos;s checklist snapshot ({snapshot.rulesMet}/{snapshot.rulesTotal} rules met).
          </span>
        </div>
        {editable && (
          <button
            type="button"
            onClick={logTrade}
            className="flex min-h-9 items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden"
          >
            <NotebookPen className="size-4" />
            Add trade
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-border border-b border-border sm:grid-cols-4 sm:divide-y-0">
        <Stat
          label="Trades"
          value={stats.open ? `${stats.closed} + ${stats.open} open` : String(stats.closed)}
        />
        <Stat
          label="Win rate"
          value={stats.winRate === null ? '—' : `${Math.round(stats.winRate * 100)}%`}
        />
        <Stat label="Expectancy" value={formatR(stats.expectancy)} tone={toneOf(stats.expectancy)} />
        <Stat
          label={`Net · PF ${stats.profitFactor === null ? '—' : stats.profitFactor.toFixed(1)}`}
          value={formatR(stats.closed ? stats.net : null, 1)}
          tone={toneOf(stats.closed ? stats.net : null)}
        />
      </div>

      <div className="grid border-b border-border sm:grid-cols-[1fr_15rem]">
        <EdgeInsight followed={stats.followed} broken={stats.broken} />
        <div className="flex flex-col justify-center gap-1 border-t border-border px-4 py-3 sm:border-l sm:border-t-0">
          <span className="text-xs text-muted-foreground">Equity curve (R)</span>
          <EquityCurve points={stats.equity} />
        </div>
      </div>

      {block.trades.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Your trade entries will appear here. Add one to record the setup, result, and review notes together.
          </p>
          {editable && (
            <button
              type="button"
              onClick={logTrade}
              className="flex min-h-9 items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-4" />
              Log your first trade
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-3 sm:p-4">
          {block.trades.map((t, index) => {
            const r = Number.parseFloat(t.result)
            const closed = !Number.isNaN(r)
            return (
              <fieldset key={t.id} className="min-w-0 rounded-lg border border-border bg-background/60 p-3 sm:p-4">
                <legend className="sr-only">Trade {index + 1}</legend>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">Trade {index + 1}</span>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {closed ? 'Closed' : 'Open'}
                    </span>
                  </div>
                  {editable && (
                    <button
                      type="button"
                      onClick={() => setTrades(block.trades.filter((x) => x.id !== t.id))}
                      aria-label={`Remove trade ${index + 1}`}
                      className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-loss focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 xl:grid-cols-[minmax(130px,0.8fr)_minmax(150px,1.2fr)_minmax(120px,0.8fr)_minmax(110px,0.7fr)]">
                  <label className={labelClass}>
                    Date
                    <input
                      type="date"
                      value={t.date}
                      aria-label={`Date for trade ${index + 1}`}
                      onChange={(e) => patchTrade(t.id, { date: e.target.value })}
                      readOnly={!editable}
                      className={inputClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Instrument
                    <input
                      id={`journal-instrument-${t.id}`}
                      value={t.instrument}
                      placeholder="e.g. ES, NQ, EUR/USD"
                      aria-label={`Instrument for trade ${index + 1}`}
                      onChange={(e) => patchTrade(t.id, { instrument: e.target.value })}
                      readOnly={!editable}
                      className={inputClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Direction
                    <select
                      value={t.direction}
                      aria-label={`Direction for trade ${index + 1}`}
                      onChange={(e) => patchTrade(t.id, { direction: e.target.value as Direction })}
                      disabled={!editable}
                      className={inputClass}
                    >
                      <option value="long">Long</option>
                      <option value="short">Short</option>
                    </select>
                  </label>
                  <label className={labelClass}>
                    Result (R)
                    <input
                      value={t.result}
                      inputMode="decimal"
                      placeholder="Open"
                      aria-label={`Result in R for trade ${index + 1}`}
                      onChange={(e) => patchTrade(t.id, { result: e.target.value })}
                      readOnly={!editable}
                      className={cn(inputClass, 'font-mono font-semibold tabular-nums', closed && toneOf(r))}
                    />
                  </label>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[minmax(90px,0.45fr)_minmax(90px,0.45fr)_minmax(0,2fr)]">
                  <label className={labelClass}>
                    Rules met
                    <input
                      type="number"
                      min={0}
                      max={t.rulesTotal}
                      value={t.rulesMet}
                      aria-label={`Rules met for trade ${index + 1}`}
                      onChange={(e) => patchTrade(t.id, { rulesMet: Number(e.target.value) })}
                      readOnly={!editable}
                      className={cn(inputClass, 'font-mono tabular-nums')}
                    />
                  </label>
                  <label className={labelClass}>
                    Rules total
                    <input
                      type="number"
                      min={0}
                      value={t.rulesTotal}
                      aria-label={`Total rules for trade ${index + 1}`}
                      onChange={(e) => {
                        const rulesTotal = Number(e.target.value)
                        patchTrade(t.id, { rulesTotal, rulesMet: Math.min(t.rulesMet, rulesTotal) })
                      }}
                      readOnly={!editable}
                      className={cn(inputClass, 'font-mono tabular-nums')}
                    />
                  </label>
                  <label className={cn(labelClass, 'col-span-2 sm:col-span-1')}>
                    Review note
                    <textarea
                      rows={2}
                      value={t.note}
                      placeholder="What went well? What would you change?"
                      aria-label={`Review note for trade ${index + 1}`}
                      onChange={(e) => patchTrade(t.id, { note: e.target.value })}
                      readOnly={!editable}
                      className={cn(inputClass, 'min-h-16 resize-y leading-relaxed')}
                    />
                  </label>
                </div>
              </fieldset>
            )
          })}
        </div>
      )}
    </section>
  )
}
