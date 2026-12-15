import { AppShell } from '@/components/app-shell'
import { StoreProvider } from '@/lib/store'
import { loadWorkspace } from '@/lib/workspace'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const { folders, playbooks } = await loadWorkspace()
  return (
    <StoreProvider initialFolders={folders} initialPlaybooks={playbooks}>
      <AppShell />
    </StoreProvider>
  )
}
