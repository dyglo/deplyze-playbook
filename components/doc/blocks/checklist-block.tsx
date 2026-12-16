'use client'

import { useRef } from 'react'
import { Check, Plus, X } from 'lucide-react'
import { useStore } from '@/lib/store'
import { uid } from '@/lib/sample-data'
import type { ChecklistBlock, ChecklistItem } from '@/lib/types'
import { cn } from '@/lib/utils'

export function ChecklistBlockView({ block }: { block: ChecklistBlock }) {
  const { mode, updateBlock, setFocusedBlock, isAdmin } = useStore()
  const editable = mode === 'edit'
  const inputs = useRef<Map<string, HTMLInputElement>>(new Map())

  const done = block.items.filter((i) => i.checked).length
  const total = block.items.length
  const complete = total > 0 && done === total
  const pct = total === 0 ? 0 : (done / total) * 100

  const setItems = (items: ChecklistItem[]) =>
    updateBlock<ChecklistBlock>(block.id, { items })

  const updateItem = (id: string, patch: Partial<ChecklistItem>) =>
    setItems(block.items.map((i) => (i.id === id ? { ...i, ...patch } : i)))

  const addItem = (afterId?: string) => {
    const item = { id: uid('c'), text: '', checked: false }
    const index = afterId
      ? block.items.findIndex((i) => i.id === afterId)
      : block.items.length - 1
    const items = [...block.items]
    items.splice(index + 1, 0, item)
    setItems(items)
    requestAnimationFrame(() => inputs.current.get(item.id)?.focus())
  }

  const removeItem = (id: string) => {
    const index = block.items.findIndex((i) => i.id === id)
    const prev = block.items[index - 1]
    setItems(block.items.filter((i) => i.id !== id))
    if (prev) requestAnimationFrame(() => inputs.current.get(prev.id)?.focus())
  }

  return (
    <section
      className="my-2 rounded-lg border border-border bg-card"
      onFocus={() => setFocusedBlock(block.id)}
      aria-label={block.title || 'Checklist'}
    >
      <header className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
        <input
          value={block.title}
          readOnly={!editable}
          onChange={(e) =>
            updateBlock<ChecklistBlock>(block.id, { title: e.target.value })
          }
          placeholder="Checklist title"
          aria-label="Checklist title"
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-foreground outline-none placeholder:text-muted-foreground"
        />
        <span
          className={cn(
            'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium',
            complete
              ? 'bg-profit-soft text-profit'
              : 'bg-loss-soft text-loss',
          )}
        >
          {complete ? 'Valid setup' : `${total - done} rule${total - done === 1 ? '' : 's'} open`}
        </span>
      </header>

      <div className="h-1 w-full bg-muted" aria-hidden>
        <div
          className="h-full bg-profit transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="flex flex-col py-1.5">
        {block.items.map((item) => (
          <li
            key={item.id}
            className="group flex items-center gap-3 px-4 py-1.5"
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={item.checked}
              aria-label={item.text || 'Checklist item'}
              disabled={!isAdmin}
              onClick={() => updateItem(item.id, { checked: !item.checked })}
              className={cn(
                'flex size-4.5 shrink-0 items-center justify-center rounded border transition-colors disabled:cursor-not-allowed',
                item.checked
                  ? 'border-profit bg-profit text-primary-foreground'
                  : 'border-input bg-card hover:border-foreground/40',
              )}
            >
              {item.checked && <Check className="size-3" strokeWidth={3} />}
            </button>
            <input
              ref={(el) => {
                if (el) inputs.current.set(item.id, el)
                else inputs.current.delete(item.id)
              }}
              value={item.text}
              readOnly={!editable}
              placeholder="Add a rule…"
              aria-label="Rule text"
              onChange={(e) => updateItem(item.id, { text: e.target.value })}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                if (!editable) return
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addItem(item.id)
                }
                if (e.key === 'Backspace' && item.text === '') {
                  e.preventDefault()
                  removeItem(item.id)
                }
              }}
              className={cn(
                'min-w-0 flex-1 bg-transparent text-sm leading-relaxed outline-none placeholder:text-muted-foreground/60',
                item.checked
                  ? 'text-muted-foreground line-through decoration-muted-foreground/50'
                  : 'text-foreground',
              )}
            />
            {editable && (
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label="Remove rule"
                className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
              >
                <X className="size-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>

      <footer className="flex items-center justify-between border-t border-border px-4 py-2">
        {editable ? (
          <button
            type="button"
            onClick={() => addItem()}
            className="flex items-center gap-1.5 rounded px-1 py-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <Plus className="size-3.5" />
            Add rule
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">
            {isAdmin ? 'Tick each rule as it confirms' : 'View only — contact the admin to change rules'}
          </span>
        )}
        <span className="font-mono text-xs text-muted-foreground">
          {done}/{total}
        </span>
      </footer>
    </section>
  )
}
