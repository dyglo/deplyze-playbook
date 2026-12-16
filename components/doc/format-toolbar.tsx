'use client'

import { useEffect, useState } from 'react'
import {
  Bold,
  Eye,
  Highlighter,
  ImagePlus,
  Italic,
  LayoutList,
  List,
  ListChecks,
  NotebookPen,
  Printer,
  Redo2,
  Table2,
  Undo2,
} from 'lucide-react'
import { createBlock } from '@/lib/block-factories'
import { toggleHighlight } from '@/lib/selection'
import { useStore } from '@/lib/store'
import type { TextBlockType } from '@/lib/types'
import { isTextBlock } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ZOOM_LEVELS } from './menu-bar'

type InlineFormat = 'bold' | 'italic' | 'highlight'

function useInlineState() {
  const [state, setState] = useState<Record<InlineFormat, boolean>>({
    bold: false,
    italic: false,
    highlight: false,
  })
  useEffect(() => {
    const onChange = () => {
      const node = window.getSelection()?.anchorNode
      const el = node instanceof Element ? node : node?.parentElement
      setState({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        highlight: Boolean(el?.closest('.doc-editable mark')),
      })
    }
    document.addEventListener('selectionchange', onChange)
    return () => document.removeEventListener('selectionchange', onChange)
  }, [])
  return state
}

function ToolButton({
  label,
  active,
  disabled,
  onPress,
  children,
  wide,
}: {
  label: string
  active?: boolean
  disabled?: boolean
  onPress: () => void
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={wide ? undefined : label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      className={cn(
        'flex h-8 shrink-0 items-center justify-center gap-1.5 rounded text-sm transition-colors disabled:pointer-events-none disabled:opacity-35',
        wide ? 'px-2 font-medium' : 'w-8',
        active
          ? 'bg-profit-soft text-profit'
          : 'text-foreground/75 hover:bg-accent hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function Divider() {
  return <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />
}

const selectClass =
  'h-8 shrink-0 rounded bg-transparent px-1.5 text-sm text-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35'

export function FormatToolbar() {
  const { active, mode, zoom, setZoom, focusedBlockId, setBlockType, insertBlock, setMode, isAdmin } =
    useStore()
  const inline = useInlineState()
  const focused = active.blocks.find((b) => b.id === focusedBlockId)
  const textFocused = focused && isTextBlock(focused) ? focused : null
  const anchor = focusedBlockId ?? active.blocks[active.blocks.length - 1]?.id
  const editing = mode === 'edit'

  const blockType = (type: TextBlockType) => {
    if (textFocused) setBlockType(textFocused.id, type)
  }

  return (
    <div className="shrink-0 bg-card px-3 pb-2 print:hidden">
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex h-10 items-center overflow-x-auto rounded-full bg-muted px-2"
      >
        <ToolButton label="Undo (Ctrl+Z)" disabled={!editing} onPress={() => document.execCommand('undo')}>
          <Undo2 className="size-4" />
        </ToolButton>
        <ToolButton label="Redo (Ctrl+Y)" disabled={!editing} onPress={() => document.execCommand('redo')}>
          <Redo2 className="size-4" />
        </ToolButton>
        <ToolButton label="Print (Ctrl+P)" onPress={() => window.print()}>
          <Printer className="size-4" />
        </ToolButton>
        <label className="contents">
          <span className="sr-only">Zoom</span>
          <select
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className={cn(selectClass, 'w-[4.5rem]')}
          >
            {ZOOM_LEVELS.map((z) => (
              <option key={z} value={z}>
                {z}%
              </option>
            ))}
          </select>
        </label>

        {editing ? (
          <>
            <Divider />
            <label className="contents">
              <span className="sr-only">Text style</span>
              <select
                value={textFocused ? (textFocused.type === 'bullet' ? 'p' : textFocused.type) : ''}
                disabled={!textFocused}
                onMouseDown={() => {}}
                onChange={(e) => blockType(e.target.value as TextBlockType)}
                className={cn(selectClass, 'w-32')}
              >
                {!textFocused && <option value="">Text style</option>}
                <option value="p">Normal text</option>
                <option value="h1">Heading 1</option>
                <option value="h2">Heading 2</option>
              </select>
            </label>
            <Divider />
            <ToolButton
              label="Bold (Ctrl+B)"
              active={inline.bold}
              disabled={!textFocused}
              onPress={() => document.execCommand('bold')}
            >
              <Bold className="size-4" />
            </ToolButton>
            <ToolButton
              label="Italic (Ctrl+I)"
              active={inline.italic}
              disabled={!textFocused}
              onPress={() => document.execCommand('italic')}
            >
              <Italic className="size-4" />
            </ToolButton>
            <ToolButton
              label="Highlight"
              active={inline.highlight}
              disabled={!textFocused}
              onPress={toggleHighlight}
            >
              <Highlighter className="size-4" />
            </ToolButton>
            <Divider />
            <ToolButton
              label="Bulleted list"
              active={textFocused?.type === 'bullet'}
              disabled={!textFocused}
              onPress={() => blockType(textFocused?.type === 'bullet' ? 'p' : 'bullet')}
            >
              <List className="size-4" />
            </ToolButton>
            <ToolButton
              label="Insert checklist"
              onPress={() => insertBlock(createBlock('checklist'), anchor)}
            >
              <ListChecks className="size-4" />
            </ToolButton>
            <Divider />
            <ToolButton
              wide
              label="Insert Trade Setup Card"
              onPress={() => insertBlock(createBlock('setup-card'), anchor)}
            >
              <LayoutList className="size-4" />
              Setup Card
            </ToolButton>
            <ToolButton
              wide
              label="Insert Chart Image"
              onPress={() => insertBlock(createBlock('chart'), anchor)}
            >
              <ImagePlus className="size-4" />
              Chart
            </ToolButton>
            <ToolButton
              wide
              label="Insert R:R Table"
              onPress={() => insertBlock(createBlock('rr-table'), anchor)}
            >
              <Table2 className="size-4" />
              R:R Table
            </ToolButton>
            <ToolButton
              wide
              label="Insert Execution Journal"
              onPress={() => insertBlock(createBlock('trade-log'), anchor)}
            >
              <NotebookPen className="size-4" />
              Journal
            </ToolButton>
          </>
        ) : (
          <>
            <Divider />
            <span className="flex shrink-0 items-center gap-2 px-2 text-sm text-muted-foreground">
              <Eye className="size-4" aria-hidden />
              {isAdmin ? 'Review mode: read-only. Checklists stay clickable.' : 'Read-only access.'}
            </span>
            {isAdmin && <button
              type="button"
              onClick={() => setMode('edit')}
              className="shrink-0 rounded px-2 py-1 text-sm font-medium text-profit hover:bg-accent"
            >
              Back to editing
            </button>}
          </>
        )}
      </div>
    </div>
  )
}
