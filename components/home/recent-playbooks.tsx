'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import {
  ArrowDownAZ,
  Clock,
  Copy,
  FileText,
  LayoutGrid,
  List,
  MoreVertical,
  SearchX,
  Star,
  Trash2,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import type { Block, Playbook } from '@/lib/types'
import { formatEdited, useIsClient } from '@/lib/use-is-client'
import { useDismiss } from '@/lib/use-dismiss'
import { cn } from '@/lib/utils'
import { DocThumbnail } from './doc-thumbnail'

type SortKey = 'edited' | 'title'
type Layout = 'grid' | 'list'

function blockText(block: Block): string {
  switch (block.type) {
    case 'checklist':
      return [block.title, ...block.items.map((i) => i.text)].join(' ')
    case 'chart':
      return [block.caption, ...block.tags.map((t) => t.label)].join(' ')
    case 'setup-card':
      return `${block.instrument} ${block.session} ${block.timeframe}`
    case 'rr-table':
    case 'trade-log':
      return ''
    default:
      return block.html.replace(/<[^>]*>/g, '')
  }
}

function matches(p: Playbook, q: string) {
  if (!q) return true
  const hay = `${p.title} ${p.blocks.map(blockText).join(' ')}`.toLowerCase()
  return hay.includes(q.toLowerCase())
}

function CardMenu({ playbook }: { playbook: Playbook }) {
  const { openPlaybook, duplicatePlaybook, toggleStar, deletePlaybook, playbooks, isAdmin } =
    useStore()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, ref, close)

  const items = [
    { label: 'Open', icon: FileText, run: () => openPlaybook(playbook.id) },
    ...(isAdmin ? [
      { label: 'Make a copy', icon: Copy, run: () => duplicatePlaybook(playbook.id) },
      {
        label: playbook.starred ? 'Remove star' : 'Add star',
        icon: Star,
        run: () => toggleStar(playbook.id),
      },
      ...(playbooks.length > 1
        ? [
            {
              label: 'Remove',
              icon: Trash2,
              run: () => deletePlaybook(playbook.id),
              danger: true,
            },
          ]
        : []),
    ] : []),
  ]

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`More actions for ${playbook.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <MoreVertical className="size-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute bottom-9 right-0 z-30 w-44 rounded-lg border border-border bg-popover py-1 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                item.run()
                setOpen(false)
              }}
              className={cn(
                'flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-muted',
                'danger' in item && item.danger ? 'text-loss' : 'text-foreground',
              )}
            >
              <item.icon className="size-4 opacity-70" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function EditedLabel({ ts }: { ts: number }) {
  const isClient = useIsClient()
  return <span className="truncate">{isClient ? formatEdited(ts) : '\u00a0'}</span>
}

export function RecentPlaybooks({ query }: { query: string }) {
  const { playbooks, folders, openPlaybook } = useStore()
  const [folderFilter, setFolderFilter] = useState('all')
  const [sort, setSort] = useState<SortKey>('edited')
  const [layout, setLayout] = useState<Layout>('grid')

  const folderName = useMemo(
    () => Object.fromEntries(folders.map((f) => [f.id, f.name])),
    [folders],
  )

  const visible = useMemo(() => {
    const list = playbooks.filter(
      (p) =>
        matches(p, query.trim()) &&
        (folderFilter === 'all' ||
          (folderFilter === 'starred' ? p.starred : p.folderId === folderFilter)),
    )
    return list.sort((a, b) =>
      sort === 'title'
        ? a.title.localeCompare(b.title)
        : b.updatedAt - a.updatedAt,
    )
  }, [playbooks, query, folderFilter, sort])

  return (
    <section
      aria-labelledby="recent-heading"
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-8"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id="recent-heading" className="mr-auto text-base font-medium text-foreground">
          {query.trim() ? `Results for “${query.trim()}”` : 'Recent playbooks'}
        </h2>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="sr-only">Filter by strategy</span>
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="h-8 rounded-md bg-transparent pl-2 pr-1 text-sm font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All strategies</option>
            <option value="starred">Starred</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLayout(layout === 'grid' ? 'list' : 'grid')}
            aria-label={layout === 'grid' ? 'Switch to list view' : 'Switch to grid view'}
            title={layout === 'grid' ? 'List view' : 'Grid view'}
            className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {layout === 'grid' ? <List className="size-5" /> : <LayoutGrid className="size-5" />}
          </button>
          <button
            type="button"
            onClick={() => setSort(sort === 'edited' ? 'title' : 'edited')}
            aria-label={sort === 'edited' ? 'Sort by title' : 'Sort by last edited'}
            title={sort === 'edited' ? 'Sort A–Z' : 'Sort by last edited'}
            className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {sort === 'edited' ? <ArrowDownAZ className="size-5" /> : <Clock className="size-5" />}
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
          <SearchX className="size-8" aria-hidden />
          <p className="text-sm">No playbooks match. Try another search or strategy.</p>
        </div>
      ) : layout === 'grid' ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {visible.map((p) => (
            <li
              key={p.id}
              className="group flex flex-col overflow-hidden rounded-md border border-border bg-card transition-colors hover:border-profit"
            >
              <button
                type="button"
                onClick={() => openPlaybook(p.id)}
                className="flex flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <DocThumbnail blocks={p.blocks} className="h-44 border-b border-border" />
                <span className="truncate px-3 pt-3 text-sm font-medium text-foreground">
                  {p.title || 'Untitled Playbook'}
                </span>
              </button>
              <div className="flex items-center gap-2 py-1.5 pl-3 pr-1.5 text-xs text-muted-foreground">
                <FileText className="size-4 shrink-0 text-profit" aria-hidden />
                {p.starred && (
                  <Star className="size-3.5 shrink-0 fill-current text-highlight-foreground" aria-label="Starred" />
                )}
                <span className="min-w-0 flex-1 truncate">
                  <EditedLabel ts={p.updatedAt} />
                </span>
                <CardMenu playbook={p} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-md border border-border bg-card">
          {visible.map((p) => (
            <li key={p.id} className="flex items-center gap-3 pr-1.5">
              <button
                type="button"
                onClick={() => openPlaybook(p.id)}
                className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 text-left hover:bg-muted"
              >
                <FileText className="size-5 shrink-0 text-profit" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {p.title || 'Untitled Playbook'}
                </span>
                <span className="hidden w-40 truncate text-sm text-muted-foreground sm:block">
                  {folderName[p.folderId]}
                </span>
                <span className="hidden w-32 text-sm text-muted-foreground md:block">
                  <EditedLabel ts={p.updatedAt} />
                </span>
              </button>
              {p.starred && (
                <Star className="size-3.5 shrink-0 fill-current text-highlight-foreground" aria-label="Starred" />
              )}
              <CardMenu playbook={p} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
