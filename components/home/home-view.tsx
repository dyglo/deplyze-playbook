'use client'

import { useState } from 'react'
import { FileText, Search, X } from 'lucide-react'
import { RecentPlaybooks } from './recent-playbooks'
import { TemplateStrip } from './template-strip'
import { AuthControl } from '@/components/auth-control'
import { useStore } from '@/lib/store'

export function HomeView() {
  const [query, setQuery] = useState('')
  const { isAdmin } = useStore()

  return (
    <div className="flex min-h-dvh flex-col bg-card">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 bg-card px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-md bg-profit text-primary-foreground">
            <FileText className="size-5" aria-hidden />
          </span>
          <span className="hidden text-xl text-foreground sm:block">Playbooks</span>
        </div>

        <div role="search" className="mx-auto flex h-11 w-full max-w-2xl items-center gap-3 rounded-full bg-muted px-4 focus-within:bg-card focus-within:shadow-[0_1px_3px_rgba(31,35,40,0.2)]">
          <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search playbooks, rules, instruments…"
            aria-label="Search playbooks"
            className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <AuthControl />
      </header>

      <main className="flex flex-1 flex-col">
        {!query && isAdmin && <TemplateStrip />}
        <RecentPlaybooks query={query} />
      </main>
    </div>
  )
}
