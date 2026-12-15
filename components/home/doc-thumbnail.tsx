import type { Block } from '@/lib/types'
import { cn } from '@/lib/utils'

function stripTags(html: string) {
  return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')
}

function MiniBlock({ block }: { block: Block }) {
  switch (block.type) {
    case 'h1':
      return (
        <p className="truncate text-[9px] font-semibold leading-tight text-foreground">
          {stripTags(block.html)}
        </p>
      )
    case 'h2':
      return (
        <p className="truncate pt-0.5 text-[7px] font-semibold leading-tight text-foreground">
          {stripTags(block.html)}
        </p>
      )
    case 'p':
    case 'bullet':
      return (
        <p className="line-clamp-3 text-[5px] leading-[1.45] text-muted-foreground">
          {block.type === 'bullet' && '• '}
          {stripTags(block.html)}
        </p>
      )
    case 'chart':
      return block.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={block.src}
          alt=""
          className="h-12 w-full rounded-[1px] border border-border object-cover object-left"
        />
      ) : (
        <div className="h-10 w-full rounded-[1px] border border-dashed border-border bg-muted" />
      )
    case 'checklist':
      return (
        <div className="flex flex-col gap-[3px] rounded-[1px] border border-border p-1">
          {block.items.slice(0, 4).map((item) => (
            <div key={item.id} className="flex items-center gap-1">
              <span
                className={cn(
                  'size-[5px] shrink-0 rounded-[1px] border',
                  item.checked ? 'border-profit bg-profit' : 'border-input',
                )}
              />
              <span className="h-[2px] flex-1 rounded-full bg-border" />
            </div>
          ))}
        </div>
      )
    case 'rr-table':
      return (
        <div className="flex flex-col rounded-[1px] border border-border">
          {block.rows.slice(0, 3).map((row) => (
            <div
              key={row.id}
              className="flex h-[7px] items-center gap-1 border-b border-border px-1 last:border-0"
            >
              <span className="h-[2px] w-3 rounded-full bg-border" />
              <span className="ml-auto h-[2px] w-2 rounded-full bg-loss/60" />
              <span className="h-[2px] w-2 rounded-full bg-profit/70" />
            </div>
          ))}
        </div>
      )
    case 'setup-card':
      return (
        <div className="flex items-center gap-1 rounded-[1px] border border-border px-1 py-[3px]">
          <span className="truncate text-[5px] font-medium text-foreground">
            {block.instrument}
          </span>
          <span
            className={cn(
              'ml-auto rounded-[1px] px-[2px] text-[4px] font-medium',
              block.bias === 'long'
                ? 'bg-profit-soft text-profit'
                : 'bg-loss-soft text-loss',
            )}
          >
            {block.bias.toUpperCase()}
          </span>
        </div>
      )
    case 'trade-log':
      return (
        <div className="flex h-5 items-end gap-[2px] rounded-[1px] border border-border p-[3px]">
          {(block.trades.length
            ? block.trades.slice(-8)
            : [{ id: 'e', result: '' }]
          ).map((t) => {
            const r = Number.parseFloat(t.result)
            return (
              <span
                key={t.id}
                className={cn(
                  'w-[3px] rounded-[0.5px]',
                  Number.isNaN(r) ? 'bg-border' : r >= 0 ? 'bg-profit' : 'bg-loss',
                )}
                style={{ height: `${Math.min(100, 25 + Math.abs(r || 0) * 18)}%` }}
              />
            )
          })}
        </div>
      )
  }
}

/** A static, scaled-down preview of a playbook page. */
export function DocThumbnail({
  blocks,
  className,
}: {
  blocks: Block[]
  className?: string
}) {
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none flex flex-col gap-1 overflow-hidden bg-card px-3.5 pt-4',
        className,
      )}
    >
      {blocks.slice(0, 9).map((block) => (
        <MiniBlock key={block.id} block={block} />
      ))}
    </div>
  )
}
