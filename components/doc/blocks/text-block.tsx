'use client'

import { useStore } from '@/lib/store'
import { uid } from '@/lib/sample-data'
import type { TextBlock } from '@/lib/types'
import { cn } from '@/lib/utils'
import { EditableText } from '../editable-text'

const styles: Record<TextBlock['type'], string> = {
  h1: 'text-3xl font-semibold tracking-tight text-foreground text-balance pt-6 pb-1',
  h2: 'text-xl font-semibold tracking-tight text-foreground text-balance pt-5 pb-0.5',
  p: 'text-base leading-relaxed text-foreground/90 py-1',
  bullet: 'text-base leading-relaxed text-foreground/90 py-0.5',
}

const placeholders: Record<TextBlock['type'], string> = {
  h1: 'Heading 1',
  h2: 'Heading 2',
  p: 'Type your notes…',
  bullet: 'List item',
}

export function TextBlockView({ block }: { block: TextBlock }) {
  const {
    mode,
    updateBlock,
    insertBlock,
    removeBlock,
    setFocusedBlock,
    focusRequest,
    requestFocus,
  } = useStore()
  const editable = mode === 'edit'
  const isHeading = block.type === 'h1' || block.type === 'h2'

  const editor = (
    <EditableText
      html={block.html}
      editable={editable}
      placeholder={placeholders[block.type]}
      className={cn(styles[block.type], 'min-w-0 flex-1')}
      role={isHeading ? 'heading' : undefined}
      ariaLevel={block.type === 'h1' ? 2 : block.type === 'h2' ? 3 : undefined}
      autoFocus={focusRequest === block.id}
      onFocused={() => {
        setFocusedBlock(block.id)
        if (focusRequest === block.id) requestFocus(null)
      }}
      onChange={(html) => updateBlock<TextBlock>(block.id, { html })}
      onKeyDown={(e, el) => {
        if (e.nativeEvent.isComposing || e.keyCode === 229) return
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault()
          if (block.type === 'bullet' && el.textContent === '') {
            updateBlock<TextBlock>(block.id, { type: 'p' })
            return
          }
          insertBlock(
            {
              id: uid('b'),
              type: block.type === 'bullet' ? 'bullet' : 'p',
              html: '',
            },
            block.id,
          )
        }
        if (e.key === 'Backspace' && el.textContent === '' && !isHeading) {
          e.preventDefault()
          if (block.type === 'bullet') {
            updateBlock<TextBlock>(block.id, { type: 'p' })
          } else {
            removeBlock(block.id)
          }
        }
      }}
    />
  )

  if (block.type === 'bullet') {
    return (
      <div className="flex items-start gap-3 pl-1">
        <span
          aria-hidden
          className="mt-3 size-1.5 shrink-0 rounded-full bg-foreground/70"
        />
        {editor}
      </div>
    )
  }

  return editor
}
