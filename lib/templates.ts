import { cloneBlocks } from './block-factories'
import { samplePlaybooks } from './sample-data'
import type { Block } from './types'

export type PlaybookTemplate = {
  id: string
  name: string
  variant: string
  title: string
  folderId: string | null
  /** Source blocks; cloned with fresh ids and reset state on use. */
  blocks: Block[]
}

function fromSample(id: string) {
  return samplePlaybooks.find((p) => p.id === id)?.blocks ?? []
}

const tradeReview: Block[] = [
  { id: 't-r1', type: 'h1', html: 'Post-Trade Review' },
  {
    id: 't-r2',
    type: 'p',
    html: 'Grade the <b>execution</b>, not the outcome. A losing trade that followed every rule is an A.',
  },
  {
    id: 't-r3',
    type: 'setup-card',
    instrument: 'NAS100',
    timeframe: '15m / 1m',
    session: 'NY AM',
    bias: 'short',
    status: 'Closed',
    invalidation: '',
  },
  { id: 't-r4', type: 'chart', src: null, caption: 'Entry, stop and exit marked on the chart.', tags: [] },
  {
    id: 't-r5',
    type: 'checklist',
    title: 'Execution grade',
    items: [
      { id: 't-r5a', text: 'Waited for the setup to fully form', checked: false },
      { id: 't-r5b', text: 'Risk sized from the R:R table, not by feel', checked: false },
      { id: 't-r5c', text: 'Stop placed at structural invalidation', checked: false },
      { id: 't-r5d', text: 'Managed the trade per plan (no early exit)', checked: false },
    ],
  },
  { id: 't-r6', type: 'h2', html: 'What went well' },
  { id: 't-r7', type: 'bullet', html: '' },
  { id: 't-r8', type: 'h2', html: 'What to fix next time' },
  { id: 't-r9', type: 'bullet', html: '' },
]

const sessionPlan: Block[] = [
  { id: 't-s1', type: 'h1', html: 'Daily Bias & Session Plan' },
  {
    id: 't-s2',
    type: 'p',
    html: 'Mark the <mark>draw on liquidity</mark> before the open. No plan, no trade.',
  },
  { id: 't-s3', type: 'h2', html: 'Key levels' },
  { id: 't-s4', type: 'bullet', html: 'Previous day high / low' },
  { id: 't-s5', type: 'bullet', html: 'Asian range high / low' },
  { id: 't-s6', type: 'bullet', html: 'Unfilled 1H FVG' },
  {
    id: 't-s7',
    type: 'checklist',
    title: 'Pre-market checklist',
    items: [
      { id: 't-s7a', text: 'HTF bias written down (bullish / bearish)', checked: false },
      { id: 't-s7b', text: 'High-impact news times checked', checked: false },
      { id: 't-s7c', text: 'Max daily loss set (e.g. -2R)', checked: false },
    ],
  },
  { id: 't-s8', type: 'trade-log', trades: [] },
]

export const playbookTemplates: PlaybookTemplate[] = [
  {
    id: 'blank',
    name: 'Blank playbook',
    variant: '',
    title: 'Untitled Playbook',
    folderId: null,
    blocks: [
      { id: 't-b1', type: 'h1', html: 'Setup Overview' },
      { id: 't-b2', type: 'p', html: '' },
    ],
  },
  {
    id: 'range-short',
    name: 'Range Sweep',
    variant: 'EMA rejection short',
    title: 'Range High Sweep Short',
    folderId: 'f-sweeps',
    blocks: fromSample('p-range-short'),
  },
  {
    id: 'vwap-long',
    name: 'VWAP Breakout',
    variant: 'Retest long',
    title: 'VWAP Breakout Retest Long',
    folderId: 'f-trend',
    blocks: fromSample('p-vwap-long'),
  },
  {
    id: 'bsl-scaling',
    name: 'BSL Scaling',
    variant: '3-leg short',
    title: 'BSL Sweep Scaling Short',
    folderId: 'f-sweeps',
    blocks: fromSample('p-bsl'),
  },
  {
    id: 'trade-review',
    name: 'Trade Review',
    variant: 'Post-trade grading',
    title: 'Post-Trade Review',
    folderId: null,
    blocks: tradeReview,
  },
  {
    id: 'session-plan',
    name: 'Session Plan',
    variant: 'Daily bias',
    title: 'Daily Bias & Session Plan',
    folderId: 'f-sessions',
    blocks: sessionPlan,
  },
]

export function instantiateTemplate(template: PlaybookTemplate) {
  return cloneBlocks(template.blocks, true)
}
