'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { cloneBlocks } from './block-factories'
import { sampleFolders, samplePlaybooks, uid } from './sample-data'
import { instantiateTemplate, playbookTemplates } from './templates'
import { saveWorkspace } from './workspace'
import type {
  AppView,
  Block,
  DocMode,
  Folder,
  Playbook,
  TextBlockType,
} from './types'
import { isTextBlock } from './types'

type SaveState = 'saved' | 'saving'

type StoreValue = {
  folders: Folder[]
  playbooks: Playbook[]
  active: Playbook
  view: AppView
  mode: DocMode
  zoom: number
  sidebarOpen: boolean
  saveState: SaveState
  lastSavedAt: number
  focusedBlockId: string | null
  focusRequest: string | null
  goHome: () => void
  openPlaybook: (id: string) => void
  createFromTemplate: (templateId: string) => void
  duplicatePlaybook: (id: string) => void
  moveToFolder: (id: string, folderId: string) => void
  toggleStar: (id: string) => void
  setZoom: (zoom: number) => void
  toggleSidebar: () => void
  setMode: (mode: DocMode) => void
  selectPlaybook: (id: string) => void
  createPlaybook: (folderId?: string) => void
  deletePlaybook: (id: string) => void
  createFolder: () => void
  renameFolder: (id: string, name: string) => void
  toggleFolder: (id: string) => void
  setTitle: (title: string) => void
  updateBlock: <T extends Block>(id: string, patch: Partial<T>) => void
  insertBlock: (block: Block, afterId?: string | null) => void
  removeBlock: (id: string) => void
  moveBlock: (id: string, dir: -1 | 1) => void
  setBlockType: (id: string, type: TextBlockType) => void
  setFocusedBlock: (id: string | null) => void
  requestFocus: (id: string | null) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({
  children,
  initialFolders = sampleFolders,
  initialPlaybooks = samplePlaybooks,
}: {
  children: React.ReactNode
  initialFolders?: Folder[]
  initialPlaybooks?: Playbook[]
}) {
  const [folders, setFolders] = useState<Folder[]>(initialFolders)
  const [playbooks, setPlaybooks] = useState<Playbook[]>(initialPlaybooks)
  const [activeId, setActiveId] = useState(
    initialPlaybooks[0]?.id ?? samplePlaybooks[0].id,
  )
  const [view, setView] = useState<AppView>('home')
  const [zoom, setZoom] = useState(100)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mode, setMode] = useState<DocMode>('edit')
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [lastSavedAt, setLastSavedAt] = useState(() => Date.now())
  const [focusedBlockId, setFocusedBlock] = useState<string | null>(null)
  const [focusRequest, requestFocus] = useState<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const foldersRef = useRef(folders)
  const playbooksRef = useRef(playbooks)
  foldersRef.current = folders
  playbooksRef.current = playbooks

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
  }, [])

  const markDirty = useCallback(() => {
    setSaveState('saving')
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      void saveWorkspace(foldersRef.current, playbooksRef.current)
        .then((saved) => {
          if (saved.playbooks !== playbooksRef.current) {
            playbooksRef.current = saved.playbooks
            setPlaybooks(saved.playbooks)
          }
          setSaveState('saved')
          setLastSavedAt(Date.now())
        })
        .catch(() => {
          setSaveState('saving')
        })
    }, 700)
  }, [])

  const active =
    playbooks.find((p) => p.id === activeId) ?? playbooks[0]

  const updateActive = useCallback(
    (fn: (p: Playbook) => Playbook) => {
      setPlaybooks((prev) =>
        prev.map((p) =>
          p.id === activeId ? { ...fn(p), updatedAt: Date.now() } : p,
        ),
      )
      markDirty()
    },
    [activeId, markDirty],
  )

  const value = useMemo<StoreValue>(
    () => ({
      folders,
      playbooks,
      active,
      view,
      mode,
      zoom,
      sidebarOpen,
      saveState,
      lastSavedAt,
      focusedBlockId,
      focusRequest,
      setMode,
      setZoom,
      toggleSidebar: () => setSidebarOpen((o) => !o),
      setFocusedBlock,
      requestFocus,
      goHome: () => {
        setView('home')
        setFocusedBlock(null)
      },
      openPlaybook: (id) => {
        setActiveId(id)
        setFocusedBlock(null)
        setView('editor')
      },
      selectPlaybook: (id) => {
        setActiveId(id)
        setFocusedBlock(null)
      },
      createFromTemplate: (templateId) => {
        const template =
          playbookTemplates.find((t) => t.id === templateId) ??
          playbookTemplates[0]
        const folderId =
          (template.folderId &&
            folders.some((f) => f.id === template.folderId) &&
            template.folderId) ||
          folders[0]?.id ||
          'f-sweeps'
        const blocks = instantiateTemplate(template)
        const playbook: Playbook = {
          id: uid('p'),
          folderId,
          title: template.title,
          updatedAt: Date.now(),
          blocks,
        }
        setPlaybooks((prev) => [...prev, playbook])
        setFolders((prev) =>
          prev.map((f) => (f.id === folderId ? { ...f, open: true } : f)),
        )
        setActiveId(playbook.id)
        setMode('edit')
        setView('editor')
        const firstEmpty = blocks.find((b) => isTextBlock(b) && b.html === '')
        requestFocus(firstEmpty?.id ?? null)
        markDirty()
      },
      duplicatePlaybook: (id) => {
        const source = playbooks.find((p) => p.id === id)
        if (!source) return
        const copy: Playbook = {
          ...source,
          id: uid('p'),
          title: `Copy of ${source.title || 'Untitled Playbook'}`,
          starred: false,
          updatedAt: Date.now(),
          blocks: cloneBlocks(source.blocks),
        }
        setPlaybooks((prev) => [...prev, copy])
        setActiveId(copy.id)
        markDirty()
      },
      moveToFolder: (id, folderId) => {
        setPlaybooks((prev) =>
          prev.map((p) =>
            p.id === id ? { ...p, folderId, updatedAt: Date.now() } : p,
          ),
        )
        setFolders((prev) =>
          prev.map((f) => (f.id === folderId ? { ...f, open: true } : f)),
        )
        markDirty()
      },
      toggleStar: (id) => {
        setPlaybooks((prev) =>
          prev.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)),
        )
        markDirty()
      },
      createPlaybook: (folderId) => {
        const targetFolder =
          folderId ?? active?.folderId ?? folders[0]?.id ?? 'f-sweeps'
        const firstBlock = uid('b')
        const playbook: Playbook = {
          id: uid('p'),
          folderId: targetFolder,
          title: 'Untitled Playbook',
          updatedAt: Date.now(),
          blocks: [
            { id: uid('b'), type: 'h1', html: 'Setup Overview' },
            { id: firstBlock, type: 'p', html: '' },
          ],
        }
        setPlaybooks((prev) => [...prev, playbook])
        setFolders((prev) =>
          prev.map((f) => (f.id === targetFolder ? { ...f, open: true } : f)),
        )
        setActiveId(playbook.id)
        setMode('edit')
        setView('editor')
        requestFocus(firstBlock)
        markDirty()
      },
      deletePlaybook: (id) => {
        setPlaybooks((prev) => {
          if (prev.length <= 1) return prev
          const next = prev.filter((p) => p.id !== id)
          if (id === activeId) setActiveId(next[0].id)
          return next
        })
        markDirty()
      },
      createFolder: () => {
        setFolders((prev) => [
          ...prev,
          { id: uid('f'), name: 'New Strategy', open: true },
        ])
        markDirty()
      },
      renameFolder: (id, name) => {
        setFolders((prev) =>
          prev.map((f) => (f.id === id ? { ...f, name } : f)),
        )
        markDirty()
      },
      toggleFolder: (id) => {
        setFolders((prev) =>
          prev.map((f) => (f.id === id ? { ...f, open: !f.open } : f)),
        )
        markDirty()
      },
      setTitle: (title) => updateActive((p) => ({ ...p, title })),
      updateBlock: (id, patch) =>
        updateActive((p) => ({
          ...p,
          blocks: p.blocks.map((b) =>
            b.id === id ? ({ ...b, ...patch } as Block) : b,
          ),
        })),
      insertBlock: (block, afterId) => {
        updateActive((p) => {
          const index = afterId
            ? p.blocks.findIndex((b) => b.id === afterId)
            : -1
          const blocks = [...p.blocks]
          if (index === -1) blocks.push(block)
          else blocks.splice(index + 1, 0, block)
          return { ...p, blocks }
        })
        requestFocus(block.id)
        setFocusedBlock(block.id)
      },
      removeBlock: (id) => {
        updateActive((p) => {
          const index = p.blocks.findIndex((b) => b.id === id)
          const blocks = p.blocks.filter((b) => b.id !== id)
          const previous = blocks[Math.max(0, index - 1)]
          if (previous && isTextBlock(previous)) requestFocus(previous.id)
          return { ...p, blocks }
        })
      },
      moveBlock: (id, dir) =>
        updateActive((p) => {
          const index = p.blocks.findIndex((b) => b.id === id)
          const target = index + dir
          if (index < 0 || target < 0 || target >= p.blocks.length) return p
          const blocks = [...p.blocks]
          ;[blocks[index], blocks[target]] = [blocks[target], blocks[index]]
          return { ...p, blocks }
        }),
      setBlockType: (id, type) =>
        updateActive((p) => ({
          ...p,
          blocks: p.blocks.map((b) =>
            b.id === id && isTextBlock(b)
              ? { ...b, type: b.type === type ? 'p' : type }
              : b,
          ),
        })),
    }),
    [
      folders,
      playbooks,
      active,
      activeId,
      view,
      mode,
      zoom,
      sidebarOpen,
      saveState,
      lastSavedAt,
      focusedBlockId,
      focusRequest,
      markDirty,
      updateActive,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
