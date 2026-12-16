'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, ImagePlus, Plus, RefreshCw, X } from 'lucide-react'
import { useStore } from '@/lib/store'
import { uid } from '@/lib/sample-data'
import type { ChartBlock, ChartTag, TagColor } from '@/lib/types'
import { deleteStoredChart, loadChartImage, uploadChartImage } from '@/lib/workspace'
import { cn } from '@/lib/utils'

const tagStyles: Record<TagColor, { chip: string; dot: string; label: string }> = {
  rose: { chip: 'bg-loss-soft text-loss border-loss/20', dot: 'bg-loss', label: 'Entry' },
  amber: {
    chip: 'bg-highlight/60 text-highlight-foreground border-highlight-foreground/15',
    dot: 'bg-highlight-foreground',
    label: 'Continuation',
  },
  slate: { chip: 'bg-muted text-foreground border-border', dot: 'bg-muted-foreground', label: 'Neutral' },
  emerald: { chip: 'bg-profit-soft text-profit border-profit/20', dot: 'bg-profit', label: 'Target' },
}

const colorOrder: TagColor[] = ['rose', 'amber', 'slate', 'emerald']

function readImage(file: File, done: (src: string) => void) {
  if (!file.type.startsWith('image/')) return
  void uploadChartImage(file, file.type)
    .then(done)
    .catch(() => {
      const reader = new FileReader()
      reader.onload = () => typeof reader.result === 'string' && done(reader.result)
      reader.readAsDataURL(file)
    })
}

export function ChartBlockView({ block }: { block: ChartBlock }) {
  const { mode, updateBlock, setFocusedBlock } = useStore()
  const editable = mode === 'edit'
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [draft, setDraft] = useState('')
  const [draftColor, setDraftColor] = useState<TagColor>('rose')
  const [displaySrc, setDisplaySrc] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null
    if (!block.src) {
      setDisplaySrc(null)
      return
    }
    void loadChartImage(block.src)
      .then((src) => {
        if (cancelled) {
          if (src.startsWith('blob:')) URL.revokeObjectURL(src)
          return
        }
        objectUrl = src.startsWith('blob:') ? src : null
        setDisplaySrc(src)
      })
      .catch(() => setDisplaySrc(null))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [block.src])

  const update = (patch: Partial<ChartBlock>) =>
    updateBlock<ChartBlock>(block.id, patch)
  const setSrc = (src: string | null) => {
    const previous = block.src
    update({ src })
    if (previous && previous !== src) void deleteStoredChart(previous)
  }

  const addTag = () => {
    const label = draft.trim()
    if (!label) return
    update({ tags: [...block.tags, { id: uid('t'), label, color: draftColor }] })
    setDraft('')
  }

  const cycleColor = (tag: ChartTag) => {
    const next = colorOrder[(colorOrder.indexOf(tag.color) + 1) % colorOrder.length]
    update({ tags: block.tags.map((t) => (t.id === tag.id ? { ...t, color: next } : t)) })
  }

  return (
    <figure
      className="my-3 flex flex-col gap-3"
      onFocus={() => setFocusedBlock(block.id)}
      onPaste={(e) => {
        if (!editable) return
        const file = Array.from(e.clipboardData.files).find((f) =>
          f.type.startsWith('image/'),
        )
        if (file) {
          e.preventDefault()
          readImage(file, setSrc)
        }
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) readImage(file, setSrc)
          e.target.value = ''
        }}
      />

      {block.src ? (
        <div className="group relative overflow-hidden rounded-lg border border-border bg-card">
          {displaySrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displaySrc}
              alt={block.caption || 'Trade chart screenshot'}
              className="block h-auto w-full"
            />
          ) : (
            <div className="flex aspect-[2/1] items-center justify-center text-sm text-muted-foreground" role="status">
              Loading chart image…
            </div>
          )}
          {displaySrc && (
            <a
              href={displaySrc}
              download={`${block.caption.trim() || 'playbook-chart'}.png`}
              aria-label="Download chart image"
              className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-sm hover:bg-muted"
            >
              <Download className="size-3.5" aria-hidden />
              Download
            </a>
          )}
          {block.tags.length > 0 && (
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
              {block.tags.map((tag) => (
                <span
                  key={tag.id}
                  className={cn(
                    'rounded-md border px-2 py-0.5 text-xs font-medium shadow-sm backdrop-blur',
                    tagStyles[tag.color].chip,
                  )}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}
          {editable && (
            <div className="absolute right-3 top-3 flex gap-1.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground shadow-sm hover:bg-muted"
              >
                <RefreshCw className="size-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => setSrc(null)}
                aria-label="Remove image"
                className="rounded-md border border-border bg-card p-1 text-muted-foreground shadow-sm hover:bg-muted hover:text-loss"
              >
                <X className="size-4" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={!editable}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            const file = e.dataTransfer.files[0]
            if (file && editable) readImage(file, setSrc)
          }}
          className={cn(
            'flex aspect-[2/1] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-center transition-colors',
            dragging
              ? 'border-profit bg-profit-soft'
              : 'border-input bg-muted/50 hover:bg-muted',
          )}
        >
          <ImagePlus className="size-6 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">
            Upload or drop a TradingView screenshot
          </span>
          <span className="text-xs text-muted-foreground">
            You can also click here and paste with Ctrl/Cmd + V
          </span>
        </button>
      )}

      <figcaption className="flex flex-col gap-2.5">
        <input
          value={block.caption}
          readOnly={!editable}
          onChange={(e) => update({ caption: e.target.value })}
          placeholder="Add a caption…"
          aria-label="Chart caption"
          className="w-full bg-transparent text-center text-sm italic text-muted-foreground outline-none placeholder:text-muted-foreground/60"
        />

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {block.tags.map((tag) => (
            <span
              key={tag.id}
              className={cn(
                'flex items-center gap-1.5 rounded-full border py-0.5 pl-2 text-xs font-medium',
                editable ? 'pr-1' : 'pr-2.5',
                tagStyles[tag.color].chip,
              )}
            >
              <button
                type="button"
                disabled={!editable}
                onClick={() => cycleColor(tag)}
                aria-label={`Change color of ${tag.label}`}
                className={cn('size-2 rounded-full', tagStyles[tag.color].dot)}
              />
              {tag.label}
              {editable && (
                <button
                  type="button"
                  onClick={() =>
                    update({ tags: block.tags.filter((t) => t.id !== tag.id) })
                  }
                  aria-label={`Remove tag ${tag.label}`}
                  className="rounded-full p-0.5 opacity-60 hover:opacity-100"
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}

          {editable && (
            <form
              className="flex items-center gap-1 rounded-full border border-dashed border-input py-0.5 pl-1.5 pr-1"
              onSubmit={(e) => {
                e.preventDefault()
                addTag()
              }}
            >
              <div className="flex gap-0.5" role="radiogroup" aria-label="Tag color">
                {colorOrder.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={draftColor === c}
                    aria-label={tagStyles[c].label}
                    onClick={() => setDraftColor(c)}
                    className={cn(
                      'size-3 rounded-full ring-offset-1 ring-offset-card',
                      tagStyles[c].dot,
                      draftColor === c && 'ring-2 ring-foreground/30',
                    )}
                  />
                ))}
              </div>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="New tag"
                aria-label="New tag label"
                className="w-24 bg-transparent px-1 text-xs outline-none placeholder:text-muted-foreground/70"
              />
              <button
                type="submit"
                aria-label="Add tag"
                className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Plus className="size-3.5" />
              </button>
            </form>
          )}
        </div>
      </figcaption>
    </figure>
  )
}
