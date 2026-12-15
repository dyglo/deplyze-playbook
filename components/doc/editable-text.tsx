'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

type Props = {
  html: string
  onChange: (html: string) => void
  editable: boolean
  placeholder?: string
  className?: string
  autoFocus?: boolean
  onFocused?: () => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>, el: HTMLDivElement) => void
  ariaLabel?: string
  role?: string
  ariaLevel?: number
}

export function placeCaretAtEnd(el: HTMLElement) {
  el.focus()
  const range = document.createRange()
  range.selectNodeContents(el)
  range.collapse(false)
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(range)
}

export function EditableText({
  html,
  onChange,
  editable,
  placeholder,
  className,
  autoFocus,
  onFocused,
  onKeyDown,
  ariaLabel,
  role,
  ariaLevel,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (ref.current && ref.current.innerHTML !== html) {
      ref.current.innerHTML = html
    }
  }, [html])

  useEffect(() => {
    if (autoFocus && ref.current) placeCaretAtEnd(ref.current)
  }, [autoFocus])

  return (
    <div
      ref={ref}
      role={role}
      aria-level={ariaLevel}
      aria-label={ariaLabel}
      contentEditable={editable}
      suppressContentEditableWarning
      data-placeholder={editable ? placeholder : ''}
      className={cn('doc-editable', className)}
      onInput={(e) => {
        const el = e.currentTarget
        // Browsers leave a stray <br> after clearing a contentEditable; normalize so :empty placeholder shows.
        if (el.innerHTML === '<br>') el.innerHTML = ''
        onChange(el.innerHTML)
      }}
      onFocus={onFocused}
      onPaste={(e) => {
        e.preventDefault()
        const text = e.clipboardData.getData('text/plain')
        document.execCommand('insertText', false, text)
      }}
      onKeyDown={(e) => {
        if (ref.current) onKeyDown?.(e, ref.current)
      }}
    />
  )
}
