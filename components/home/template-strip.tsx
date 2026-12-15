'use client'

import { Plus } from 'lucide-react'
import { useStore } from '@/lib/store'
import { playbookTemplates } from '@/lib/templates'
import { DocThumbnail } from './doc-thumbnail'

export function TemplateStrip() {
  const { createFromTemplate } = useStore()

  return (
    <section aria-labelledby="start-heading" className="bg-muted">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pb-8 pt-5 sm:px-8">
        <div className="flex items-center justify-between">
          <h2 id="start-heading" className="text-base font-medium text-foreground">
            Start a new playbook
          </h2>
          <span className="text-sm text-muted-foreground">Template gallery</span>
        </div>

        <ul className="flex gap-4 overflow-x-auto pb-1">
          {playbookTemplates.map((template) => (
            <li key={template.id} className="w-32 shrink-0 sm:w-36">
              <button
                type="button"
                onClick={() => createFromTemplate(template.id)}
                className="group flex w-full flex-col gap-2 text-left"
              >
                <span className="flex aspect-[4/5] w-full overflow-hidden rounded-md border border-border bg-card transition-colors group-hover:border-profit group-focus-visible:border-profit">
                  {template.id === 'blank' ? (
                    <span className="flex flex-1 items-center justify-center">
                      <Plus
                        className="size-12 text-profit"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                    </span>
                  ) : (
                    <DocThumbnail blocks={template.blocks} className="flex-1" />
                  )}
                </span>
                <span className="flex flex-col px-0.5">
                  <span className="truncate text-sm font-medium text-foreground">
                    {template.name}
                  </span>
                  {template.variant && (
                    <span className="truncate text-xs text-muted-foreground">
                      {template.variant}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
