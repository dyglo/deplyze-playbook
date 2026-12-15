import { computeRow } from '@/components/doc/blocks/rr-table-block'
import { journalStats } from '@/components/doc/blocks/trade-log-block'
import type { Playbook } from './types'

function htmlToMarkdown(html: string) {
  const div = document.createElement('div')
  div.innerHTML = html
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
    if (!(node instanceof HTMLElement)) return ''
    const inner = Array.from(node.childNodes).map(walk).join('')
    switch (node.tagName) {
      case 'B':
      case 'STRONG':
        return `**${inner}**`
      case 'I':
      case 'EM':
        return `*${inner}*`
      case 'MARK':
        return `==${inner}==`
      case 'BR':
        return '\n'
      default:
        return inner
    }
  }
  return walk(div).trim()
}

export function playbookToMarkdown(p: Playbook) {
  const out: string[] = [`# ${p.title}`, '']
  for (const b of p.blocks) {
    switch (b.type) {
      case 'h1':
        out.push(`## ${htmlToMarkdown(b.html)}`, '')
        break
      case 'h2':
        out.push(`### ${htmlToMarkdown(b.html)}`, '')
        break
      case 'p':
        out.push(htmlToMarkdown(b.html), '')
        break
      case 'bullet':
        out.push(`- ${htmlToMarkdown(b.html)}`)
        break
      case 'checklist':
        out.push('', `**${b.title}**`)
        b.items.forEach((i) => out.push(`- [${i.checked ? 'x' : ' '}] ${i.text}`))
        out.push('')
        break
      case 'setup-card':
        out.push(
          '',
          `> **Setup** ${b.instrument} · ${b.timeframe} · ${b.session} · ${b.bias.toUpperCase()} · ${b.status}`,
          `> Invalidation: ${b.invalidation || '—'}`,
          '',
        )
        break
      case 'chart':
        out.push('', `![${b.caption}](chart)`, `*${b.caption}*`)
        if (b.tags.length) out.push(`Tags: ${b.tags.map((t) => t.label).join(', ')}`)
        out.push('')
        break
      case 'rr-table':
        out.push('', '| Leg | Entry | Stop | Target | Risk % | R:R |', '|---|---|---|---|---|---|')
        b.rows.forEach((r) => {
          const c = computeRow(r, b.direction)
          out.push(
            `| ${r.leg} | ${r.entry} | ${r.stop} | ${r.target} | ${r.risk} | ${c.rr !== null ? `1:${c.rr.toFixed(2)}` : 'invalid'} |`,
          )
        })
        out.push('')
        break
      case 'trade-log': {
        const s = journalStats(b.trades)
        out.push(
          '',
          `**Execution journal** · ${s.closed} closed · win rate ${s.winRate === null ? '—' : `${Math.round(s.winRate * 100)}%`} · expectancy ${s.expectancy === null ? '—' : `${s.expectancy.toFixed(2)}R`}`,
          '',
          '| Date | Instrument | Dir | Rules | R | Note |',
          '|---|---|---|---|---|---|',
        )
        b.trades.forEach((t) =>
          out.push(
            `| ${t.date} | ${t.instrument} | ${t.direction} | ${t.rulesMet}/${t.rulesTotal} | ${t.result || 'open'} | ${t.note} |`,
          ),
        )
        out.push('')
        break
      }
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n')
}

export function downloadMarkdown(p: Playbook) {
  const blob = new Blob([playbookToMarkdown(p)], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${p.title.replace(/[^\w-]+/g, '-').toLowerCase() || 'playbook'}.md`
  a.click()
  URL.revokeObjectURL(url)
}
