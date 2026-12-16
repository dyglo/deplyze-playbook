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
import { loadAuthenticatedWorkspace, saveWorkspace } from './workspace'
import { getBrowserSupabase } from './supabase'

const ADMIN_EMAIL = 'tafartechlabs@gmail.com'

type AuthUser = { id: string; email?: string; email_confirmed_at?: string | null }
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
  currentUser: AuthUser | null
  isAdmin: boolean
  authOpen: boolean
  setAuthOpen: (open: boolean) => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<string>
  signOut: () => Promise<void>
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
  const [mode, setModeState] = useState<DocMode>('review')
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [lastSavedAt, setLastSavedAt] = useState(() => Date.now())
  const [focusedBlockId, setFocusedBlock] = useState<string | null>(null)
  const [focusRequest, requestFocus] = useState<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingPlaybookId = useRef<string | null>(null)
  const currentUserId = useRef<string | null>(null)
  const foldersRef = useRef(folders)
  const playbooksRef = useRef(playbooks)
  foldersRef.current = folders
  playbooksRef.current = playbooks

  useEffect(() => {
    const supabase = getBrowserSupabase()
    if (!supabase) return
    let active = true
    const applyUser = async (user: AuthUser | null) => {
      if (!active) return
      const admin = Boolean(
        user?.email?.toLowerCase() === ADMIN_EMAIL && user.email_confirmed_at,
      )
      const userChanged = currentUserId.current !== (user?.id ?? null)
      currentUserId.current = user?.id ?? null
      setCurrentUser(user)
      setIsAdmin(admin)
      setModeState(admin ? 'edit' : 'review')
      if (!user) {
        pendingPlaybookId.current = null
        setView('home')
        setFolders(sampleFolders)
        setPlaybooks(samplePlaybooks)
        setActiveId(samplePlaybooks[0].id)
        return
      }
      if (!userChanged) return
      setAuthOpen(false)
      try {
        const saved = await loadAuthenticatedWorkspace()
        if (!active) return
        foldersRef.current = saved.folders
        playbooksRef.current = saved.playbooks
        setFolders(saved.folders)
        setPlaybooks(saved.playbooks)
        setActiveId((current) => {
          const nextId = pendingPlaybookId.current ?? current
          const resolved = saved.playbooks.some((p) => p.id === nextId)
            ? nextId
            : saved.playbooks[0]?.id ?? ''
          if (pendingPlaybookId.current) {
            setView('editor')
            pendingPlaybookId.current = null
          }
          return resolved
        })
      } catch {
        setSaveState('saving')
      }
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      void applyUser(session?.user ?? null)
    })
    void supabase.auth.getSession().then(({ data }) => applyUser(data.session?.user ?? null))
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
  }, [])

  const markDirty = useCallback(() => {
    if (!isAdmin) return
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
  }, [isAdmin])

  const active =
    playbooks.find((p) => p.id === activeId) ?? playbooks[0]

  const updateActive = useCallback(
    (fn: (p: Playbook) => Playbook) => {
      if (!isAdmin) return
      setPlaybooks((prev) =>
        prev.map((p) =>
          p.id === activeId ? { ...fn(p), updatedAt: Date.now() } : p,
        ),
      )
      markDirty()
    },
    [activeId, isAdmin, markDirty],
  )

  const value = useMemo<StoreValue>(
    () => ({
      folders,
      playbooks,
      currentUser,
      isAdmin,
      authOpen,
      setAuthOpen,
      signIn: async (email, password) => {
        const supabase = getBrowserSupabase()
        if (!supabase) throw new Error('Authentication is unavailable. Check the Supabase configuration.')
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          const message = /invalid login credentials/i.test(error.message)
            ? 'Invalid email or password.'
            : /email not confirmed/i.test(error.message)
              ? 'Confirm your email before signing in.'
              : error.status === 429
                ? 'Too many attempts. Wait a moment and try again.'
                : 'Sign-in failed unexpectedly. Try again later.'
          throw new Error(message)
        }
      },
      signUp: async (email, password) => {
        const supabase = getBrowserSupabase()
        if (!supabase) throw new Error('Authentication is unavailable. Check the Supabase configuration.')
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
              `${window.location.origin}/auth/callback`,
          },
        })
        if (error) {
          const message = /already registered|already exists/i.test(error.message)
            ? 'If this email can be used, check your inbox for the confirmation link.'
            : error.status === 429
              ? 'Too many signup attempts. Wait a moment and try again.'
              : /password/i.test(error.message)
                ? error.message
                : 'Unable to create your account. Check your details and try again.'
          throw new Error(message)
        }
        return 'Check your email for a confirmation link before signing in.'
      },
      signOut: async () => {
        const supabase = getBrowserSupabase()
        if (supabase) await supabase.auth.signOut()
      },
      active,
      view,
      mode,
      zoom,
      sidebarOpen,
      saveState,
      lastSavedAt,
      focusedBlockId,
      focusRequest,
      setMode: (nextMode) => {
        if (nextMode === 'edit' && !isAdmin) return
        setModeState(nextMode)
      },
      setZoom,
      toggleSidebar: () => setSidebarOpen((o) => !o),
      setFocusedBlock,
      requestFocus,
      goHome: () => {
        setView('home')
        setFocusedBlock(null)
      },
      openPlaybook: (id) => {
        if (!currentUser) {
          pendingPlaybookId.current = id
          setAuthOpen(true)
          return
        }
        setActiveId(id)
        setFocusedBlock(null)
        setView('editor')
      },
      selectPlaybook: (id) => {
        setActiveId(id)
        setFocusedBlock(null)
      },
      createFromTemplate: (templateId) => {
        if (!isAdmin) return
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
        setModeState('edit')
        setView('editor')
        const firstEmpty = blocks.find((b) => isTextBlock(b) && b.html === '')
        requestFocus(firstEmpty?.id ?? null)
        markDirty()
      },
      duplicatePlaybook: (id) => {
        if (!isAdmin) return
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
        if (!isAdmin) return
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
        if (!isAdmin) return
        setPlaybooks((prev) =>
          prev.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)),
        )
        markDirty()
      },
      createPlaybook: (folderId) => {
        if (!isAdmin) return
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
        setModeState('edit')
        setView('editor')
        requestFocus(firstBlock)
        markDirty()
      },
      deletePlaybook: (id) => {
        if (!isAdmin) return
        setPlaybooks((prev) => {
          if (prev.length <= 1) return prev
          const next = prev.filter((p) => p.id !== id)
          if (id === activeId) setActiveId(next[0].id)
          return next
        })
        markDirty()
      },
      createFolder: () => {
        if (!isAdmin) return
        setFolders((prev) => [
          ...prev,
          { id: uid('f'), name: 'New Strategy', open: true },
        ])
        markDirty()
      },
      renameFolder: (id, name) => {
        if (!isAdmin) return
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
      currentUser,
      isAdmin,
      authOpen,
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
