'use client'

import { NotebookPen, Plus, X } from 'lucide-react'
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

  const logTrade = () =>
    setTrades([
      ...block.trades,
      {
        id: uid('t'),
        date: todayISO(),
        instrument: snapshot.instrument || 'Instrument',
        direction: snapshot.direction,
        result: '',
        rulesMet: snapshot.rulesMet,
        rulesTotal: snapshot.rulesTotal,
        note: '',
      },
    ])

  return (
    <section
      className="my-2 overflow-hidden rounded-lg border border-border bg-card"
      onFocus={() => setFocusedBlock(block.id)}
      aria-label="Execution journal"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-foreground">Execution journal</span>
          <span className="text-xs text-muted-foreground">
            Logging snapshots the checklist: {snapshot.rulesMet}/{snapshot.rulesTotal} rules met right now
          </span>
        </div>
        <button
          type="button"
          onClick={logTrade}
          className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 print:hidden"
        >
          <NotebookPen className="size-3.5" />
          Log trade
        </button>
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
            No trades logged yet. Tick your checklist, take the trade, then press Log trade.
          </p>
          <button
            type="button"
            onClick={logTrade}
            className="flex items-center gap-1.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
          >
            <Plus className="size-3.5" />
            Log the first trade
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-sm">
            <thead>
              <tr className="bg-muted/60 text-xs text-muted-foreground">
                <th scope="col" className="border-b border-border px-3 py-2 text-left font-medium">Date</th>
                <th scope="col" className="border-b border-border px-3 py-2 text-left font-medium">Instrument</th>
                <th scope="col" className="border-b border-border px-3 py-2 text-left font-medium">Rules</th>
                <th scope="col" className="border-b border-border px-3 py-2 text-right font-medium">Result (R)</th>
                <th scope="col" className="border-b border-border px-3 py-2 text-left font-medium">Review note</th>
                {editable && <th className="w-8 border-b border-border" aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {block.trades.map((t) => {
                const r = Number.parseFloat(t.result)
                const closed = !Number.isNaN(r)
                const full = t.rulesTotal > 0 && t.rulesMet >= t.rulesTotal
                return (
                  <tr key={t.id} className="group border-b border-border last:border-b-0">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs tabular-nums text-muted-foreground">
                      {t.date}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{t.instrument}</span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 text-[11px] font-medium capitalize',
                            t.direction === 'long' ? 'bg-profit-soft text-profit' : 'bg-loss-soft text-loss',
                          )}
                        >
                          {t.direction}
                        </span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span
                        className={cn(
                          'rounded px-1.5 py-0.5 font-mono text-xs tabular-nums',
                          full ? 'bg-profit-soft text-profit' : 'bg-muted text-muted-foreground',
                        )}
                        title={full ? 'Every checklist rule met' : 'Some rules were open at entry'}
                      >
                        {t.rulesMet}/{t.rulesTotal}
                      </span>
                    </td>
                    <td className="w-28 border-x border-border p-0">
                      <input
                        value={t.result}
                        inputMode="decimal"
                        placeholder="open"
                        aria-label={`Result in R for ${t.instrument} on ${t.date}`}
                        onChange={(e) => patchTrade(t.id, { result: e.target.value })}
                        className={cn(
                          'w-full bg-transparent px-3 py-2 text-right font-mono font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground/60 focus:bg-muted/60',
                          closed && (r > 0 ? 'text-profit' : r < 0 ? 'text-loss' : 'text-foreground'),
                        )}
                      />
                    </td>
                    <td className="p-0">
                      <input
                        value={t.note}
                        placeholder="What went right or wrong?"
                        aria-label={`Review note for ${t.instrument} on ${t.date}`}
                        onChange={(e) => patchTrade(t.id, { note: e.target.value })}
                        className="w-full bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground/60 focus:bg-muted/60"
                      />
                    </td>
                    {editable && (
                      <td className="px-1 text-center">
                        <button
                          type="button"
                          onClick={() => setTrades(block.trades.filter((x) => x.id !== t.id))}
                          aria-label={`Remove trade from ${t.date}`}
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
          </table>
        </div>
      )}
    </section>
  )
}
