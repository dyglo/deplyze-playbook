'use client'

import { useCallback, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  CloudCheck,
  Copy,
  Download,
  FileText,
  FolderInput,
  Loader2,
  Printer,
  Share2,
  Star,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { downloadMarkdown, playbookToMarkdown } from '@/lib/export'
import { useDismiss } from '@/lib/use-dismiss'
import { useIsClient } from '@/lib/use-is-client'
import { cn } from '@/lib/utils'
import { MenuBar } from './menu-bar'
import { AuthControl } from '@/components/auth-control'

function SaveStatus() {
  const { saveState, lastSavedAt } = useStore()
  // Locale and timezone differ between server and browser, so format only on the client.
  const isClient = useIsClient()
  const time = isClient
    ? new Date(lastSavedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : ''
  const label =
    saveState === 'saving' ? 'Saving…' : time ? `Saved at ${time}` : 'Saved'
  return (
    <span
      title={label}
      aria-live="polite"
      className="flex items-center gap-1.5 rounded-full p-1.5 text-xs text-muted-foreground"
    >
      {saveState === 'saving' ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <CloudCheck className="size-4" aria-hidden />
      )}
      <span className="hidden md:inline">{label}</span>
    </span>
  )
}

function MoveToFolder() {
  const { active, folders, moveToFolder } = useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, ref, close)
  const current = folders.find((f) => f.id === active.folderId)

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title={`Move (in ${current?.name ?? 'no folder'})`}
        aria-label="Move to strategy folder"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <FolderInput className="size-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-9 z-50 w-56 rounded-md border border-border bg-popover py-1.5 shadow-lg"
        >
          <p className="px-3 pb-1 text-xs text-muted-foreground">Move to strategy</p>
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              role="menuitemradio"
              aria-checked={f.id === active.folderId}
              onClick={() => {
                moveToFolder(active.id, f.id)
                setOpen(false)
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-foreground hover:bg-muted"
            >
              <span className="flex size-4 items-center justify-center">
                {f.id === active.folderId && <Check className="size-3.5" />}
              </span>
              <span className="truncate">{f.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ShareMenu() {
  const { active } = useStore()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, ref, close)

  const items = [
    {
      label: copied ? 'Copied to clipboard' : 'Copy as Markdown',
      icon: copied ? Check : Copy,
      run: async () => {
        await navigator.clipboard.writeText(playbookToMarkdown(active))
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      },
      keepOpen: true,
    },
    { label: 'Download .md', icon: Download, run: () => downloadMarkdown(active) },
    { label: 'Print / Save as PDF', icon: Printer, run: () => window.print() },
  ]

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-full bg-profit-soft pl-4 pr-3 text-sm font-medium text-profit hover:bg-profit-soft/70"
      >
        <Share2 className="size-4" />
        <span className="hidden sm:inline">Share</span>
        <ChevronDown className="size-3.5" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-50 w-56 rounded-md border border-border bg-popover py-1.5 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={async () => {
                await item.run()
                if (!item.keepOpen) setOpen(false)
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-foreground hover:bg-muted"
            >
              <item.icon className="size-4 text-muted-foreground" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function TopBar() {
  const { active, mode, setMode, setTitle, goHome, toggleStar, isAdmin } = useStore()

  return (
    <header className="flex shrink-0 items-center gap-2 bg-card px-3 pb-1 pt-2 print:hidden">
      <button
        type="button"
        onClick={goHome}
        aria-label="Back to all playbooks"
        title="Playbooks home"
        className="flex size-10 shrink-0 items-center justify-center rounded-md text-profit hover:bg-muted"
      >
        <FileText className="size-7" strokeWidth={1.75} />
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 items-center gap-0.5">
          <input
            value={active.title}
            onChange={(e) => setTitle(e.target.value)}
            readOnly={!isAdmin || mode === 'review'}
            aria-label="Document title"
            placeholder="Untitled Playbook"
            size={Math.max(12, Math.min(48, active.title.length + 1))}
            className="min-w-0 truncate rounded border border-transparent px-1.5 text-lg text-foreground outline-none hover:border-border focus:border-profit read-only:hover:border-transparent"
          />
          {isAdmin && <button
            type="button"
            onClick={() => toggleStar(active.id)}
            aria-pressed={Boolean(active.starred)}
            aria-label={active.starred ? 'Remove star' : 'Star playbook'}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Star
              className={cn(
                'size-4',
                active.starred && 'fill-current text-highlight-foreground',
              )}
            />
          </button>}
          {isAdmin && <MoveToFolder />}
          <SaveStatus />
        </div>
        <MenuBar />
      </div>

      {isAdmin ? <div
        role="radiogroup"
        aria-label="Document mode"
        className="flex h-9 items-center rounded-full border border-border p-0.5 text-sm font-medium"
      >
        {(['edit', 'review'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              'h-full rounded-full px-3 capitalize transition-colors',
              mode === m
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {m === 'edit' ? 'Editing' : 'Review'}
          </button>
        ))}
      </div> : <span className="rounded-full bg-muted px-3 py-2 text-xs text-muted-foreground">Read only</span>}

      <ShareMenu />
      <AuthControl />
    </header>
  )
}
