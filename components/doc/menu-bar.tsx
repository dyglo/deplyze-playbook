'use client'

import { useCallback, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { createBlock, insertableLabels, type InsertableKind } from '@/lib/block-factories'
import { downloadMarkdown, playbookToMarkdown } from '@/lib/export'
import { restoreAndHighlight, runInlineCommand } from '@/lib/selection'
import { useStore } from '@/lib/store'
import type { TextBlockType } from '@/lib/types'
import { isTextBlock } from '@/lib/types'
import { useDismiss } from '@/lib/use-dismiss'
import { cn } from '@/lib/utils'

type MenuItem =
  | {
      label: string
      run: () => void
      shortcut?: string
      checked?: boolean
      disabled?: boolean
      danger?: boolean
    }
  | 'separator'

type Menu = { label: string; items: MenuItem[] }

export const ZOOM_LEVELS = [75, 90, 100, 125, 150]

export function MenuBar() {
  const store = useStore()
  const {
    active,
    folders,
    playbooks,
    mode,
    zoom,
    sidebarOpen,
    focusedBlockId,
  } = store
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpenIndex(null), [])
  useDismiss(openIndex !== null, ref, close)

  const editing = mode === 'edit'
  const focused = active.blocks.find((b) => b.id === focusedBlockId)
  const textFocused = focused && isTextBlock(focused) ? focused : null
  const anchor = focusedBlockId ?? active.blocks[active.blocks.length - 1]?.id

  const setType = (type: TextBlockType) => {
    if (textFocused) store.setBlockType(textFocused.id, type)
  }

  const menus: Menu[] = [
    {
      label: 'File',
      items: [
        { label: 'New blank playbook', run: () => store.createPlaybook(active.folderId) },
        { label: 'Make a copy', run: () => store.duplicatePlaybook(active.id) },
        'separator',
        ...folders.map((f) => ({
          label: `Move to ${f.name}`,
          checked: f.id === active.folderId,
          run: () => store.moveToFolder(active.id, f.id),
        })),
        'separator',
        {
          label: 'Copy as Markdown',
          run: () => void navigator.clipboard.writeText(playbookToMarkdown(active)),
        },
        { label: 'Download .md', run: () => downloadMarkdown(active) },
        { label: 'Print / Save as PDF', shortcut: 'Ctrl+P', run: () => window.print() },
        'separator',
        {
          label: 'Move to trash',
          danger: true,
          disabled: playbooks.length < 2,
          run: () => {
            store.deletePlaybook(active.id)
            store.goHome()
          },
        },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', disabled: !editing, run: () => runInlineCommand('undo') },
        { label: 'Redo', shortcut: 'Ctrl+Y', disabled: !editing, run: () => runInlineCommand('redo') },
        'separator',
        { label: 'Bold', shortcut: 'Ctrl+B', disabled: !textFocused || !editing, run: () => runInlineCommand('bold') },
        { label: 'Italic', shortcut: 'Ctrl+I', disabled: !textFocused || !editing, run: () => runInlineCommand('italic') },
        { label: 'Highlight', disabled: !textFocused || !editing, run: restoreAndHighlight },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Edit mode', checked: mode === 'edit', run: () => store.setMode('edit') },
        { label: 'Review mode', checked: mode === 'review', run: () => store.setMode('review') },
        'separator',
        { label: 'Show sidebar', checked: sidebarOpen, run: store.toggleSidebar },
        'separator',
        ...ZOOM_LEVELS.map((z) => ({
          label: `Zoom ${z}%`,
          checked: zoom === z,
          run: () => store.setZoom(z),
        })),
      ],
    },
    {
      label: 'Insert',
      items: (Object.keys(insertableLabels) as InsertableKind[]).map((kind) => ({
        label: insertableLabels[kind],
        disabled: !editing,
        run: () => store.insertBlock(createBlock(kind), anchor),
      })),
    },
    {
      label: 'Format',
      items: (
        [
          ['p', 'Normal text'],
          ['h1', 'Heading 1'],
          ['h2', 'Heading 2'],
          ['bullet', 'Bulleted list'],
        ] as const
      ).map(([type, label]) => ({
        label,
        checked: textFocused?.type === type,
        disabled: !textFocused || !editing,
        run: () => setType(type),
      })),
    },
  ]

  return (
    <div ref={ref} role="menubar" aria-label="Document menu" className="-ml-1.5 flex items-center">
      {menus
        .filter((menu) => store.isAdmin || menu.label === 'File' || menu.label === 'View')
        .map((menu, i) => {
        const menuItems = menu.items.filter((item) => {
          if (store.isAdmin || item === 'separator') return true
          if (menu.label === 'View' && item.label === 'Edit mode') return false
          if (menu.label === 'File') {
            return !['New blank playbook', 'Make a copy', 'Move to trash'].includes(item.label) && !item.label.startsWith('Move to ')
          }
          return true
        })
        const open = openIndex === i
        return (
          <div key={menu.label} className="relative">
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={open}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setOpenIndex(open ? null : i)}
              onMouseEnter={() => openIndex !== null && setOpenIndex(i)}
              className={cn(
                'rounded px-1.5 py-0.5 text-sm text-foreground hover:bg-muted',
                open && 'bg-muted',
              )}
            >
              {menu.label}
            </button>
            {open && (
              <div
                role="menu"
                aria-label={menu.label}
                className="absolute left-0 top-7 z-50 max-h-[70vh] w-60 overflow-y-auto rounded-md border border-border bg-popover py-1.5 shadow-lg"
              >
                {menuItems.map((item, j) =>
                  item === 'separator' ? (
                    <div key={`sep-${j}`} role="separator" className="my-1.5 h-px bg-border" />
                  ) : (
                    <button
                      key={item.label}
                      type="button"
                      role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
                      aria-checked={item.checked}
                      disabled={item.disabled}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        item.run()
                        setOpenIndex(null)
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 py-1.5 pl-2 pr-4 text-left text-sm hover:bg-muted disabled:pointer-events-none disabled:opacity-40',
                        item.danger ? 'text-loss' : 'text-foreground',
                      )}
                    >
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        {item.checked && <Check className="size-3.5" />}
                      </span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.shortcut && (
                        <span className="text-xs text-muted-foreground">{item.shortcut}</span>
                      )}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
