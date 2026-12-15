'use client'

import { useStore } from '@/lib/store'
import { DocumentSheet } from './doc/document-sheet'
import { FolderSidebar } from './doc/folder-sidebar'
import { FormatToolbar } from './doc/format-toolbar'
import { TopBar } from './doc/top-bar'
import { HomeView } from './home/home-view'

export function AppShell() {
  const { view, sidebarOpen } = useStore()

  if (view === 'home') return <HomeView />

  return (
    <div className="flex h-dvh flex-col bg-card print:h-auto">
      <TopBar />
      <FormatToolbar />
      <div className="flex min-h-0 flex-1 border-t border-border bg-background">
        {sidebarOpen && <FolderSidebar />}
        <main className="min-w-0 flex-1 overflow-y-auto print:overflow-visible">
          <div className="px-3 py-6 sm:px-14 print:p-0">
            <DocumentSheet />
          </div>
        </main>
      </div>
    </div>
  )
}
