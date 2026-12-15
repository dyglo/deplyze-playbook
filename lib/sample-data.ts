import type { Block, Folder, Playbook } from './types'

let counter = 0
export function uid(prefix = 'b') {
  counter += 1
  return `${prefix}-${Date.now().toString(36)}-${counter}`
}

export const sampleFolders: Folder[] = [
  { id: 'f-sweeps', name: 'Liquidity Sweeps', open: true },
  { id: 'f-trend', name: 'Trend Continuation', open: true },
  { id: 'f-mss', name: 'Market Structure Shifts', open: true },
  { id: 'f-sessions', name: 'Session Setups', open: false },
]

const bslBlocks: Block[] = [
  { id: 's1', type: 'h1', html: 'Setup Overview' },
  {
    id: 's2',
    type: 'p',
    html: 'Price engineers <b>equal highs</b> above the Asian / London range, building a pool of <mark>buy-side liquidity (BSL)</mark>. We do nothing until that liquidity is swept. After the raid we wait for a <b>bearish displacement</b> that breaks short-term structure, then scale into shorts on each retracement and target external <b>sell-side liquidity (SSL)</b> below the range.',
  },
  {
    id: 's3',
    type: 'setup-card',
    instrument: 'NAS100',
    timeframe: '15m bias / 1m entry',
    session: 'NY AM Killzone',
    bias: 'short',
    status: 'Active',
    invalidation: 'Candle body closes back above the swept high.',
  },
  { id: 's4', type: 'h2', html: 'Interactive Confluence Checklist' },
  {
    id: 's5',
    type: 'checklist',
    title: 'Pre-trade rules',
    items: [
      { id: 'c1', text: 'BSL swept on 15m/1H (equal highs taken)', checked: true },
      { id: 'c2', text: 'Bearish displacement candle closes back inside range', checked: true },
      { id: 'c3', text: 'Market structure shift: last higher low broken', checked: true },
      { id: 'c4', text: 'Entry 1 on FVG / order block retest in premium', checked: false },
      { id: 'c5', text: 'Re-entry on structure break (new lower high confirmed)', checked: false },
      { id: 'c6', text: 'Clean path to external SSL, no HTF support in the way', checked: false },
    ],
  },
  { id: 's6', type: 'h2', html: 'Chart Reference' },
  {
    id: 's7',
    type: 'chart',
    src: '/charts/sweep-reentry.png',
    caption:
      'NAS100 15m: BSL raid at the session high, three scaled short entries into SSL.',
    tags: [
      { id: 't1', label: 'Entry 1: Sweep', color: 'rose' },
      { id: 't2', label: 'Entry 2: Continuation', color: 'amber' },
      { id: 't3', label: 'Entry 3: Re-entry', color: 'slate' },
      { id: 't4', label: 'TP: SSL', color: 'emerald' },
    ],
  },
  { id: 's8', type: 'h2', html: 'Position Scaling & Risk' },
  {
    id: 's9',
    type: 'rr-table',
    direction: 'short',
    rows: [
      { id: 'r1', leg: 'Leg 1', entry: '18420', stop: '18445', target: '18310', risk: '0.5' },
      { id: 'r2', leg: 'Leg 2', entry: '18385', stop: '18402', target: '18310', risk: '0.3' },
      { id: 'r3', leg: 'Leg 3', entry: '18350', stop: '18366', target: '18290', risk: '0.2' },
    ],
  },
  { id: 's10', type: 'h2', html: 'Execution Notes' },
  { id: 's11', type: 'bullet', html: 'Only add Leg 2 once Leg 1 is at <b>break-even</b>.' },
  { id: 's12', type: 'bullet', html: 'Skip the setup if the sweep prints outside a killzone.' },
  {
    id: 's13',
    type: 'bullet',
    html: 'Take 50% at the internal low, trail the rest above each new <i>lower high</i>.',
  },
]

const rangeShortBlocks: Block[] = [
  { id: 'rs1', type: 'h1', html: 'Setup Overview' },
  {
    id: 'rs2',
    type: 'p',
    html: 'After a strong impulse fails, price settles into a <b>defined range</b> under a declining <mark>50 EMA</mark>. We wait for a <b>sweep of the range high</b> into the EMA, short the rejection, and add two more legs as price breaks back through the <b>range midpoint</b>. The target is the <b>range low</b>, the external sell-side liquidity.',
  },
  {
    id: 'rs3',
    type: 'setup-card',
    instrument: 'XAUUSD',
    timeframe: '1H range / 5m entry',
    session: 'London to NY overlap',
    bias: 'short',
    status: 'Active',
    invalidation: '1H candle closes above the range high and holds above the EMA.',
  },
  { id: 'rs4', type: 'h2', html: 'Interactive Confluence Checklist' },
  {
    id: 'rs5',
    type: 'checklist',
    title: 'Pre-trade rules',
    items: [
      { id: 'rsc1', text: 'Range high, midpoint and low marked on the 1H', checked: true },
      { id: 'rsc2', text: '50 EMA is sloping down and sits at or above the range high', checked: true },
      { id: 'rsc3', text: 'Wick sweeps the range high, then the body closes back inside', checked: true },
      { id: 'rsc4', text: 'Entry 1 on the 5m rejection candle at the EMA', checked: false },
      { id: 'rsc5', text: 'Entry 2 only after a 5m lower high below the sweep', checked: false },
      { id: 'rsc6', text: 'Entry 3 on the retest of the range midpoint from below', checked: false },
    ],
  },
  { id: 'rs6', type: 'h2', html: 'Chart Reference' },
  {
    id: 'rs7',
    type: 'chart',
    src: '/charts/range-sweep-ema-short.png',
    caption:
      'Range-high sweep into the declining 50 EMA, scaled into three shorts, all targeting the range low.',
    tags: [
      { id: 'rst1', label: 'Sweep: Range High', color: 'rose' },
      { id: 'rst2', label: 'EMA Rejection', color: 'amber' },
      { id: 'rst3', label: 'Midpoint Break', color: 'slate' },
      { id: 'rst4', label: 'TP: Range Low', color: 'emerald' },
    ],
  },
  { id: 'rs8', type: 'h2', html: 'Position Scaling & Risk' },
  {
    id: 'rs9',
    type: 'rr-table',
    direction: 'short',
    rows: [
      { id: 'rsr1', leg: 'Leg 1: Sweep', entry: '2658.0', stop: '2664.0', target: '2626.0', risk: '0.4' },
      { id: 'rsr2', leg: 'Leg 2: Lower high', entry: '2651.5', stop: '2657.5', target: '2626.0', risk: '0.35' },
      { id: 'rsr3', leg: 'Leg 3: Midpoint', entry: '2641.0', stop: '2646.0', target: '2626.0', risk: '0.25' },
    ],
  },
  { id: 'rs10', type: 'h2', html: 'Execution Notes' },
  { id: 'rs11', type: 'bullet', html: 'Move Leg 1 to <b>break-even</b> before adding Leg 2.' },
  { id: 'rs12', type: 'bullet', html: 'If price accepts above the EMA for two 5m closes, close every leg.' },
  {
    id: 'rs13',
    type: 'bullet',
    html: 'Take partials at the midpoint and hold the runner into the <i>range low</i>.',
  },
  { id: 'rs14', type: 'h2', html: 'Execution Journal' },
  {
    id: 'rs15',
    type: 'trade-log',
    trades: [
      { id: 'rsj1', date: '2026-11-24', instrument: 'XAUUSD', direction: 'short', result: '3.4', rulesMet: 6, rulesTotal: 6, note: 'Clean sweep into the EMA. All three legs filled.' },
      { id: 'rsj2', date: '2026-11-27', instrument: 'XAUUSD', direction: 'short', result: '-1', rulesMet: 4, rulesTotal: 6, note: 'Shorted before the body closed back inside. Got squeezed.' },
      { id: 'rsj3', date: '2026-12-02', instrument: 'XAUUSD', direction: 'short', result: '2.1', rulesMet: 6, rulesTotal: 6, note: 'Only Legs 1 and 2 filled. Midpoint never retested.' },
      { id: 'rsj4', date: '2026-12-05', instrument: 'XAUUSD', direction: 'short', result: '-1', rulesMet: 5, rulesTotal: 6, note: 'EMA was flat. Should have skipped it.' },
      { id: 'rsj5', date: '2026-12-09', instrument: 'XAUUSD', direction: 'short', result: '4.2', rulesMet: 6, rulesTotal: 6, note: 'Textbook. Runner hit the range low.' },
      { id: 'rsj6', date: '2026-12-11', instrument: 'XAUUSD', direction: 'short', result: '0', rulesMet: 6, rulesTotal: 6, note: 'Stopped at break-even after Leg 1.' },
    ],
  },
]

const vwapLongBlocks: Block[] = [
  { id: 'vl1', type: 'h1', html: 'Setup Overview' },
  {
    id: 'vl2',
    type: 'p',
    html: 'Anchor <b>VWAP</b> to the swing low. Once price reclaims the 50 EMA and rides the <mark>upper VWAP band</mark>, a horizontal resistance that breaks becomes support. We go long on the <b>first retest of the broken level</b> while price holds above the upper band, targeting a measured move.',
  },
  {
    id: 'vl3',
    type: 'setup-card',
    instrument: 'NAS100',
    timeframe: '15m trend / 5m entry',
    session: 'NY AM Session',
    bias: 'long',
    status: 'Planned',
    invalidation: '15m candle closes back below the broken level and the upper VWAP band.',
  },
  { id: 'vl4', type: 'h2', html: 'Interactive Confluence Checklist' },
  {
    id: 'vl5',
    type: 'checklist',
    title: 'Pre-trade rules',
    items: [
      { id: 'vlc1', text: 'VWAP anchored to the last major swing low', checked: true },
      { id: 'vlc2', text: 'Price trading above the 50 EMA, with the EMA turning up', checked: true },
      { id: 'vlc3', text: 'Horizontal resistance broken with a displacement candle', checked: false },
      { id: 'vlc4', text: 'Retest wicks into the level but the body holds above it', checked: false },
      { id: 'vlc5', text: 'Upper VWAP band is acting as dynamic support', checked: false },
      { id: 'vlc6', text: 'No high-impact news inside the next 30 minutes', checked: false },
    ],
  },
  { id: 'vl6', type: 'h2', html: 'Chart Reference' },
  {
    id: 'vl7',
    type: 'chart',
    src: '/charts/vwap-breakout-retest-long.png',
    caption:
      'Breakout of horizontal resistance, retest wick at the level and upper VWAP band, long into continuation.',
    tags: [
      { id: 'vlt1', label: 'Break: Resistance', color: 'slate' },
      { id: 'vlt2', label: 'Retest: VWAP Band', color: 'amber' },
      { id: 'vlt3', label: 'Entry: Long', color: 'emerald' },
      { id: 'vlt4', label: 'Stop: Below Level', color: 'rose' },
    ],
  },
  { id: 'vl8', type: 'h2', html: 'Position Scaling & Risk' },
  {
    id: 'vl9',
    type: 'rr-table',
    direction: 'long',
    rows: [
      { id: 'vlr1', leg: 'Leg 1: Retest', entry: '21480', stop: '21440', target: '21600', risk: '0.6' },
      { id: 'vlr2', leg: 'Leg 2: Higher low', entry: '21515', stop: '21485', target: '21600', risk: '0.4' },
    ],
  },
  { id: 'vl10', type: 'h2', html: 'Execution Notes' },
  { id: 'vl11', type: 'bullet', html: 'Never chase the breakout candle. Wait for the <b>retest</b>.' },
  { id: 'vl12', type: 'bullet', html: 'Add Leg 2 only after a 5m higher low prints above the level.' },
  {
    id: 'vl13',
    type: 'bullet',
    html: 'Trail the stop under the <i>upper VWAP band</i> once price is at +1R.',
  },
  { id: 'vl14', type: 'h2', html: 'Execution Journal' },
  {
    id: 'vl15',
    type: 'trade-log',
    trades: [
      { id: 'vlj1', date: '2026-12-01', instrument: 'NAS100', direction: 'long', result: '2.6', rulesMet: 6, rulesTotal: 6, note: 'Retest held right on the upper band.' },
      { id: 'vlj2', date: '2026-12-04', instrument: 'NAS100', direction: 'long', result: '-1', rulesMet: 3, rulesTotal: 6, note: 'Chased the breakout candle. No retest.' },
      { id: 'vlj3', date: '2026-12-10', instrument: 'NAS100', direction: 'long', result: '1.8', rulesMet: 6, rulesTotal: 6, note: 'Took partials early. Runner ran to 3R.' },
    ],
  },
]

// Fixed seed so server and client render the same order.
const SEED_TIME = Date.UTC(2026, 11, 14, 9, 30)

export const samplePlaybooks: Playbook[] = [
  {
    id: 'p-range-short',
    folderId: 'f-sweeps',
    title: 'Range High Sweep + EMA Rejection Short',
    blocks: rangeShortBlocks,
    updatedAt: SEED_TIME - 1440000,
  },
  {
    id: 'p-vwap-long',
    folderId: 'f-trend',
    title: 'VWAP Band Breakout Retest Long',
    blocks: vwapLongBlocks,
    updatedAt: SEED_TIME - 10800000,
  },
  {
    id: 'p-bsl',
    folderId: 'f-sweeps',
    title: 'BSL Sweep + Short Scaling Playbook',
    blocks: bslBlocks,
    updatedAt: SEED_TIME - 93600000,
  },
  {
    id: 'p-ssl',
    folderId: 'f-sweeps',
    title: 'SSL Sweep Long Reversal',
    updatedAt: SEED_TIME - 180000000,
    blocks: [
      { id: 'l1', type: 'h1', html: 'Setup Overview' },
      {
        id: 'l2',
        type: 'p',
        html: 'Mirror of the BSL playbook. Equal lows get raided into a HTF discount array, then we look for a <b>bullish displacement</b> and buy the first FVG retest.',
      },
      {
        id: 'l3',
        type: 'checklist',
        title: 'Pre-trade rules',
        items: [
          { id: 'lc1', text: 'SSL swept into HTF discount', checked: false },
          { id: 'lc2', text: 'Bullish displacement + MSS', checked: false },
          { id: 'lc3', text: 'Entry on FVG retest', checked: false },
        ],
      },
    ],
  },
  {
    id: 'p-mss',
    folderId: 'f-mss',
    title: '15m MSS + FVG Entry',
    updatedAt: SEED_TIME - 432000000,
    blocks: [
      { id: 'm1', type: 'h1', html: 'Setup Overview' },
      {
        id: 'm2',
        type: 'p',
        html: 'A shift in market structure on the 15m confirmed by a displacement leg that leaves a fair value gap. The FVG is the only valid entry zone.',
      },
    ],
  },
  {
    id: 'p-sb',
    folderId: 'f-sessions',
    title: 'NY AM Silver Bullet',
    updatedAt: SEED_TIME - 720000000,
    blocks: [
      { id: 'n1', type: 'h1', html: 'Setup Overview' },
      {
        id: 'n2',
        type: 'p',
        html: 'Trade only between 10:00 and 11:00 NY time. First FVG after a liquidity raid, targeting the opposing pool.',
      },
    ],
  },
  {
    id: 'p-judas',
    folderId: 'f-sessions',
    title: 'London Open Judas Swing',
    updatedAt: SEED_TIME - 1224000000,
    blocks: [{ id: 'j1', type: 'h1', html: 'Setup Overview' }, { id: 'j2', type: 'p', html: '' }],
  },
]
