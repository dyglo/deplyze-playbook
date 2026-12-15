export type TextBlockType = 'h1' | 'h2' | 'p' | 'bullet'

export type TextBlock = {
  id: string
  type: TextBlockType
  html: string
}

export type ChecklistItem = {
  id: string
  text: string
  checked: boolean
}

export type ChecklistBlock = {
  id: string
  type: 'checklist'
  title: string
  items: ChecklistItem[]
}

export type TagColor = 'rose' | 'amber' | 'slate' | 'emerald'

export type ChartTag = {
  id: string
  label: string
  color: TagColor
}

export type ChartBlock = {
  id: string
  type: 'chart'
  src: string | null
  caption: string
  tags: ChartTag[]
}

export type RRRow = {
  id: string
  leg: string
  entry: string
  stop: string
  target: string
  risk: string
}

export type Direction = 'long' | 'short'

export type RRTableBlock = {
  id: string
  type: 'rr-table'
  direction: Direction
  rows: RRRow[]
}

export type SetupStatus = 'Planned' | 'Active' | 'Closed'

export type SetupCardBlock = {
  id: string
  type: 'setup-card'
  instrument: string
  timeframe: string
  session: string
  bias: Direction
  status: SetupStatus
  invalidation: string
}

export type JournalTrade = {
  id: string
  date: string
  instrument: string
  direction: Direction
  result: string
  rulesMet: number
  rulesTotal: number
  note: string
}

export type TradeLogBlock = {
  id: string
  type: 'trade-log'
  trades: JournalTrade[]
}

export type Block =
  | TextBlock
  | ChecklistBlock
  | ChartBlock
  | RRTableBlock
  | SetupCardBlock
  | TradeLogBlock

export type Folder = {
  id: string
  name: string
  open: boolean
}

export type Playbook = {
  id: string
  folderId: string
  title: string
  blocks: Block[]
  updatedAt: number
  starred?: boolean
}

export type DocMode = 'edit' | 'review'

export type AppView = 'home' | 'editor'

export function isTextBlock(block: Block): block is TextBlock {
  return (
    block.type === 'h1' ||
    block.type === 'h2' ||
    block.type === 'p' ||
    block.type === 'bullet'
  )
}
