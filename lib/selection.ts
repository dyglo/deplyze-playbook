'use client'

let savedRange: Range | null = null

function editableOf(node: Node | null | undefined) {
  const el = node instanceof Element ? node : node?.parentElement
  return el?.closest<HTMLElement>('.doc-editable[contenteditable="true"]') ?? null
}

/** Remembers the last caret inside the document so menus can act on it after stealing focus. */
export function trackDocSelection() {
  const onChange = () => {
    const sel = window.getSelection()
    if (sel && sel.rangeCount > 0 && editableOf(sel.anchorNode)) {
      savedRange = sel.getRangeAt(0).cloneRange()
    }
  }
  document.addEventListener('selectionchange', onChange)
  return () => document.removeEventListener('selectionchange', onChange)
}

export function restoreDocSelection() {
  if (!savedRange) return false
  const editable = editableOf(savedRange.startContainer)
  if (!editable || !editable.isConnected) return false
  editable.focus({ preventScroll: true })
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(savedRange)
  return true
}

export function runInlineCommand(command: 'bold' | 'italic' | 'undo' | 'redo') {
  restoreDocSelection()
  document.execCommand(command)
}

export function toggleHighlight() {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return
  const node = sel.anchorNode
  const el = node instanceof Element ? node : node?.parentElement
  const mark = el?.closest('.doc-editable mark')
  if (mark) {
    const range = document.createRange()
    range.selectNodeContents(mark)
    sel.removeAllRanges()
    sel.addRange(range)
    document.execCommand('insertHTML', false, mark.innerHTML)
    return
  }
  if (sel.isCollapsed) return
  const container = document.createElement('div')
  container.appendChild(sel.getRangeAt(0).cloneContents())
  document.execCommand('insertHTML', false, `<mark>${container.innerHTML}</mark>`)
}

export function restoreAndHighlight() {
  restoreDocSelection()
  toggleHighlight()
}
