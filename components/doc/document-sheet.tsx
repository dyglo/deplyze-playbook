'use client'

import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useStore } from '@/lib/store'
import type { Block } from '@/lib/types'
import { isTextBlock } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ChartBlockView } from './blocks/chart-block'
import { ChecklistBlockView } from './blocks/checklist-block'
import { RRTableBlockView } from './blocks/rr-table-block'
import { SetupCardBlockView } from './blocks/setup-card-block'
import { TextBlockView } from './blocks/text-block'
import { TradeLogBlockView } from './blocks/trade-log-block'

function BlockContent({ block }: { block: Block }) {
  if (isTextBlock(block)) return <TextBlockView block={block} />
  switch (block.type) {
    case 'checklist':
      return <ChecklistBlockView block={block} />
    case 'chart':
      return <ChartBlockView block={block} />
    case 'rr-table':
      return <RRTableBlockView block={block} />
    case 'setup-card':
      return <SetupCardBlockView block={block} />
    case 'trade-log':
      return <TradeLogBlockView block={block} />
  }
}

function BlockFrame({
  block,
  index,
  count,
}: {
  block: Block
  index: number
  count: number
}) {
  const { mode, moveBlock, removeBlock, focusedBlockId } = useStore()
  const editable = mode === 'edit'

  return (
    <div id={`block-${block.id}`} className="group/block relative scroll-mt-6">
      {editable && (
        <div
          className={cn(
            'absolute -left-11 top-1 flex flex-col gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/block:opacity-100 print:hidden',
            focusedBlockId === block.id && 'opacity-60',
          )}
        >
          <button
            type="button"
            onClick={() => moveBlock(block.id, -1)}
            disabled={index === 0}
            aria-label="Move block up"
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
          >
            <ArrowUp className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => moveBlock(block.id, 1)}
            disabled={index === count - 1}
            aria-label="Move block down"
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
          >
            <ArrowDown className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => removeBlock(block.id)}
            aria-label="Delete block"
            className="rounded p-1 text-muted-foreground hover:bg-loss-soft hover:text-loss"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      )}
      <BlockContent block={block} />
    </div>
  )
}

export function DocumentSheet() {
  const { active, mode, zoom, insertBlock } = useStore()
  const last = active.blocks[active.blocks.length - 1]

  return (
    <article
      aria-label={active.title}
      style={zoom === 100 ? undefined : { zoom: zoom / 100 }}
      className="mx-auto w-full max-w-3xl rounded-sm border border-border bg-card shadow-[0_1px_3px_rgba(31,35,40,0.06),0_8px_24px_-12px_rgba(31,35,40,0.12)] print:max-w-none print:border-0 print:shadow-none"
    >
      <div className="flex flex-col px-6 pb-24 pt-10 sm:px-16 sm:pt-14">
        {active.blocks.map((block, i) => (
          <BlockFrame
            key={block.id}
            block={block}
            index={i}
            count={active.blocks.length}
          />
        ))}

        {mode === 'edit' && (
          <button
            type="button"
            onClick={() =>
              insertBlock({ id: `b-${Date.now()}`, type: 'p', html: '' }, last?.id)
            }
            className="mt-4 min-h-16 w-full cursor-text rounded text-left text-sm text-muted-foreground/0 hover:text-muted-foreground/60 print:hidden"
          >
            Click to keep writing…
          </button>
        )}
      </div>
    </article>
  )
}
