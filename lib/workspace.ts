import { sampleFolders, samplePlaybooks } from './sample-data'
import { createSupabase, getBrowserSupabase } from './supabase'
import type { Block, ChartBlock, Folder, Playbook } from './types'

type FolderRow = {
  id: string
  name: string
  is_open: boolean
  sort_order: number
}

type PlaybookRow = {
  id: string
  folder_id: string
  title: string
  blocks: Block[]
  starred: boolean
  sort_order: number
  updated_at: string
}

function db() {
  return typeof window === 'undefined' ? createSupabase() : getBrowserSupabase()
}

function toFolder(row: FolderRow): Folder {
  return { id: row.id, name: row.name, open: row.is_open }
}

const CHART_BUCKET = 'chart-images'
const CHART_URL = /\/storage\/v1\/object\/(?:public|sign)\/chart-images\/([^?]+)/

function chartPath(src: string | null) {
  if (!src) return null
  const match = CHART_URL.exec(src)
  if (match) return decodeURIComponent(match[1])
  return src.startsWith('uploads/') && !src.includes('..') ? src : null
}

function toPlaybook(row: PlaybookRow): Playbook {
  return {
    id: row.id,
    folderId: row.folder_id,
    title: row.title,
    blocks: row.blocks,
    starred: row.starred,
    updatedAt: new Date(row.updated_at).getTime(),
  }
}

export async function loadChartImage(src: string) {
  const path = chartPath(src)
  if (!path) return src
  const supabase = getBrowserSupabase()
  if (!supabase) throw new Error('Supabase is not configured')
  const { data, error } = await supabase.storage.from(CHART_BUCKET).download(path)
  if (error) throw error
  return URL.createObjectURL(data)
}

export async function uploadChartImage(file: Blob, contentType: string) {
  const supabase = db()
  if (!supabase) throw new Error('Supabase is not configured')
  const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') || 'png'
  const path = `uploads/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(CHART_BUCKET).upload(path, file, {
    contentType,
    upsert: false,
  })
  if (error) throw error
  return path
}

export async function deleteStoredChart(src: string | null) {
  const path = chartPath(src)
  const supabase = db()
  if (!supabase || !path) return
  await supabase.storage.from(CHART_BUCKET).remove([path])
}

function dataUrlToBlob(dataUrl: string) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl)
  if (!match) return null
  const bytes = Uint8Array.from(atob(match[2]), (char) => char.charCodeAt(0))
  return { blob: new Blob([bytes], { type: match[1] }), contentType: match[1] }
}

async function persistChartSources(playbooks: Playbook[]) {
  let changed = false
  const next = await Promise.all(
    playbooks.map(async (playbook) => {
      let playbookChanged = false
      const blocks = await Promise.all(
        playbook.blocks.map(async (block) => {
          if (block.type !== 'chart' || !block.src?.startsWith('data:')) return block
          const file = dataUrlToBlob(block.src)
          if (!file) return block
          try {
            const src = await uploadChartImage(file.blob, file.contentType)
            playbookChanged = true
            return { ...block, src } satisfies ChartBlock
          } catch {
            return block
          }
        }),
      )
      if (!playbookChanged) return playbook
      changed = true
      return { ...playbook, blocks }
    }),
  )
  return changed ? next : playbooks
}

export async function saveWorkspace(folders: Folder[], playbooks: Playbook[]) {
  const supabase = db()
  if (!supabase) return { folders, playbooks }

  const storedPlaybooks = await persistChartSources(playbooks)
  const folderRows = folders.map((folder, index) => ({
    id: folder.id,
    name: folder.name,
    is_open: folder.open,
    sort_order: index,
    updated_at: new Date().toISOString(),
  }))
  const playbookRows = storedPlaybooks.map((playbook, index) => ({
    id: playbook.id,
    folder_id: playbook.folderId,
    title: playbook.title,
    blocks: playbook.blocks,
    starred: playbook.starred ?? false,
    sort_order: index,
    updated_at: new Date(playbook.updatedAt).toISOString(),
  }))

  const folderSave = await supabase.from('folders').upsert(folderRows)
  if (folderSave.error) throw folderSave.error
  const playbookSave = await supabase.from('playbooks').upsert(playbookRows)
  if (playbookSave.error) throw playbookSave.error

  if (playbookRows.length) {
    const removedPlaybooks = await supabase
      .from('playbooks')
      .delete()
      .not('id', 'in', `(${playbookRows.map((row) => row.id).join(',')})`)
    if (removedPlaybooks.error) throw removedPlaybooks.error
  }
  if (folderRows.length) {
    const removedFolders = await supabase
      .from('folders')
      .delete()
      .not('id', 'in', `(${folderRows.map((row) => row.id).join(',')})`)
    if (removedFolders.error) throw removedFolders.error
  }

  return { folders, playbooks: storedPlaybooks }
}

async function fetchWorkspace() {
  const supabase = db()
  if (!supabase) return null
  const folders = await supabase
    .from('folders')
    .select('id, name, is_open, sort_order')
    .order('sort_order')
  if (folders.error) throw folders.error
  const playbooks = await supabase
    .from('playbooks')
    .select('id, folder_id, title, blocks, starred, sort_order, updated_at')
    .order('sort_order')
  if (playbooks.error) throw playbooks.error
  return {
    folders: (folders.data as FolderRow[]).map(toFolder),
    playbooks: await Promise.all((playbooks.data as PlaybookRow[]).map(toPlaybook)),
  }
}

export async function loadAuthenticatedWorkspace() {
  const workspace = await fetchWorkspace()
  if (!workspace) throw new Error('Supabase is not configured')
  return workspace
}

export async function loadWorkspace(): Promise<{ folders: Folder[]; playbooks: Playbook[] }> {
  const fallback = { folders: sampleFolders, playbooks: samplePlaybooks }
  try {
    const supabase = db()
    if (!supabase) return fallback
    const existing = await supabase.from('folders').select('id', { count: 'exact', head: true })
    if (existing.error) return fallback
    if (!existing.count) await saveWorkspace(sampleFolders, samplePlaybooks)
    return (await fetchWorkspace()) ?? fallback
  } catch {
    return fallback
  }
}
