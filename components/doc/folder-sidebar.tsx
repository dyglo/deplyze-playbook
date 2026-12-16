'use client'

import { useState } from 'react'
import { isTextBlock, type TextBlock } from '@/lib/types'
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Plus,
  Trash2,
} from 'lucide-react'
import { useStore } from '@/lib/store'
import { cn } from '@/lib/utils'

export function FolderSidebar() {
  const {
    folders,
    playbooks,
    active,
    selectPlaybook,
    createPlaybook,
    deletePlaybook,
    createFolder,
    renameFolder,
    toggleFolder,
    goHome,
    isAdmin,
  } = useStore()
  const [outlineOpen, setOutlineOpen] = useState(true)
  const outline = active.blocks.filter(
    (b): b is TextBlock =>
      isTextBlock(b) &&
      (b.type === 'h1' || b.type === 'h2') &&
      b.html.replace(/<[^>]*>/g, '').trim() !== '',
  )

  return (
    <nav
      aria-label="Playbooks"
      className="flex h-full w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar print:hidden"
    >
      <div className="flex flex-col gap-2 p-3">
        <button
          type="button"
          onClick={goHome}
          className="flex h-9 items-center gap-3 rounded-full px-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <ArrowLeft className="size-5" />
          All playbooks
        </button>
        {isAdmin && <button
          type="button"
          onClick={() => createPlaybook()}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-border bg-card text-sm font-medium text-foreground shadow-sm hover:bg-muted"
        >
          <Plus className="size-4" />
          New Playbook
        </button>}
      </div>

      <div className="soft-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-4">
      <section aria-labelledby="sidebar-strategies" className="flex flex-col">
      <div className="flex items-center justify-between px-4 pb-1 pt-2">
        <h2
          id="sidebar-strategies"
          className="text-xs font-medium text-muted-foreground"
        >
          Strategies
        </h2>
        {isAdmin && <button
          type="button"
          onClick={createFolder}
          aria-label="New strategy folder"
          className="rounded p-1 text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
        >
          <FolderPlus className="size-3.5" />
        </button>}
      </div>

      <ul className="flex flex-col gap-0.5 px-2">
        {folders.map((folder) => {
          const docs = playbooks.filter((p) => p.folderId === folder.id)
          const FolderIcon = folder.open ? FolderOpen : Folder
          return (
            <li key={folder.id}>
              <div className="group flex h-8 items-center gap-1 rounded-md pr-1 hover:bg-sidebar-accent">
                <button
                  type="button"
                  onClick={() => toggleFolder(folder.id)}
                  aria-expanded={folder.open}
                  aria-label={`${folder.open ? 'Collapse' : 'Expand'} ${folder.name}`}
                  className="flex h-full items-center gap-1 pl-1.5 text-muted-foreground"
                >
                  <ChevronRight
                    className={cn(
                      'size-3.5 transition-transform',
                      folder.open && 'rotate-90',
                    )}
                  />
                  <FolderIcon className="size-4" />
                </button>
                <input
                  value={folder.name}
                  onChange={(e) => renameFolder(folder.id, e.target.value)}
                  readOnly={!isAdmin}
                  aria-label="Folder name"
                  className="min-w-0 flex-1 truncate rounded bg-transparent px-1 text-sm font-medium text-sidebar-foreground outline-none focus:bg-card"
                />
                <span className="text-xs text-muted-foreground group-hover:hidden">
                  {docs.length}
                </span>
                {isAdmin && <button
                  type="button"
                  onClick={() => createPlaybook(folder.id)}
                  aria-label={`New playbook in ${folder.name}`}
                  className="hidden rounded p-1 text-muted-foreground hover:bg-card hover:text-foreground group-hover:block"
                >
                  <Plus className="size-3.5" />
                </button>}
              </div>

              {folder.open && (
                <ul className="ml-4 flex flex-col gap-0.5 border-l border-sidebar-border py-0.5 pl-2">
                  {docs.length === 0 && (
                    <li className="px-2 py-1 text-xs text-muted-foreground">
                      No playbooks yet
                    </li>
                  )}
                  {docs.map((doc) => {
                    const isActive = doc.id === active.id
                    return (
                      <li key={doc.id} className="group/doc relative">
                        <button
                          type="button"
                          onClick={() => selectPlaybook(doc.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={cn(
                            'flex h-8 w-full items-center gap-2 rounded-md pl-2 pr-7 text-left text-sm transition-colors',
                            isActive
                              ? 'bg-card font-medium text-foreground shadow-sm ring-1 ring-border'
                              : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                          )}
                        >
                          <FileText
                            className={cn(
                              'size-3.5 shrink-0',
                              isActive && 'text-profit',
                            )}
                          />
                          <span className="truncate">
                            {doc.title || 'Untitled Playbook'}
                          </span>
                        </button>
                        {isAdmin && playbooks.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deletePlaybook(doc.id)}
                            aria-label={`Delete ${doc.title}`}
                            className="absolute right-1 top-1.5 hidden rounded p-1 text-muted-foreground hover:text-loss focus-visible:block group-hover/doc:block"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      </section>

      {outline.length > 0 && (
        <section className="flex flex-col">
          <button
            type="button"
            onClick={() => setOutlineOpen((o) => !o)}
            aria-expanded={outlineOpen}
            className="mx-2 flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
          >
            <ChevronRight
              className={cn(
                'size-3.5 transition-transform',
                outlineOpen && 'rotate-90',
              )}
            />
            Outline
          </button>
          {outlineOpen && (
          <ul className="ml-4 mt-0.5 flex flex-col border-l border-sidebar-border pl-2 pr-2">
            {outline.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById(`block-${b.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className={cn(
                    'flex h-7 w-full items-center truncate rounded-md pr-2 text-left text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                    b.type === 'h1' ? 'pl-2 text-foreground' : 'pl-4',
                  )}
                >
                  {b.html.replace(/<[^>]*>/g, '')}
                </button>
              </li>
            ))}
          </ul>
          )}
        </section>
      )}
      </div>

      <p className="px-4 py-2.5 text-xs leading-relaxed text-muted-foreground">
        Changes are kept for this session.
      </p>
    </nav>
  )
}
