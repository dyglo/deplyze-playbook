import { uid } from './sample-data'
import type { Block } from './types'

export type InsertableKind =
  | 'paragraph'
  | 'checklist'
  | 'setup-card'
  | 'chart'
  | 'rr-table'
  | 'trade-log'

export const insertableLabels: Record<InsertableKind, string> = {
  paragraph: 'Text paragraph',
  checklist: 'Confluence checklist',
  'setup-card': 'Trade setup card',
  chart: 'Chart image',
  'rr-table': 'R:R scaling table',
  'trade-log': 'Execution journal',
}

export function createBlock(kind: InsertableKind): Block {
  switch (kind) {
    case 'paragraph':
      return { id: uid('b'), type: 'p', html: '' }
    case 'checklist':
      return {
        id: uid('b'),
        type: 'checklist',
        title: 'Confluence checklist',
        items: [{ id: uid('c'), text: '', checked: false }],
      }
    case 'setup-card':
      return {
        id: uid('b'),
        type: 'setup-card',
        instrument: 'NAS100',
        timeframe: '15m / 1m',
        session: 'NY AM',
        bias: 'short',
        status: 'Planned',
        invalidation: '',
      }
    case 'chart':
      return { id: uid('b'), type: 'chart', src: null, caption: '', tags: [] }
    case 'rr-table':
      return {
        id: uid('b'),
        type: 'rr-table',
        direction: 'short',
        rows: [
          { id: uid('r'), leg: 'Leg 1', entry: '', stop: '', target: '', risk: '0.5' },
          { id: uid('r'), leg: 'Leg 2', entry: '', stop: '', target: '', risk: '0.3' },
          { id: uid('r'), leg: 'Leg 3', entry: '', stop: '', target: '', risk: '0.2' },
        ],
      }
    case 'trade-log':
      return { id: uid('b'), type: 'trade-log', trades: [] }
  }
}

/** Deep-copies blocks with fresh ids. `fresh` resets live state for a template. */
export function cloneBlocks(blocks: Block[], fresh = false): Block[] {
  return blocks.map((block) => {
    const id = uid('b')
    switch (block.type) {
      case 'checklist':
        return {
          ...block,
          id,
          items: block.items.map((item) => ({
            ...item,
            id: uid('c'),
            checked: fresh ? false : item.checked,
          })),
        }
      case 'chart':
        return {
          ...block,
          id,
          tags: block.tags.map((tag) => ({ ...tag, id: uid('t') })),
        }
      case 'rr-table':
        return {
          ...block,
          id,
          rows: block.rows.map((row) => ({ ...row, id: uid('r') })),
        }
      case 'setup-card':
        return { ...block, id, status: fresh ? 'Planned' : block.status }
      case 'trade-log':
        return {
          ...block,
          id,
          trades: fresh
            ? []
            : block.trades.map((trade) => ({ ...trade, id: uid('j') })),
        }
      default:
        return { ...block, id }
    }
  })
}
