'use client'

import { useSyncExternalStore } from 'react'

const subscribeNoop = () => () => {}

/** False during SSR and hydration, true afterwards. Use for locale/time-dependent text. */
export function useIsClient() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  )
}

export function formatEdited(ts: number, now = Date.now()) {
  const diff = now - ts
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return 'Edited just now'
  if (diff < hour) return `Edited ${Math.floor(diff / minute)} min ago`
  if (diff < day) return `Edited ${Math.floor(diff / hour)}h ago`
  if (diff < 7 * day) return `Edited ${Math.floor(diff / day)}d ago`
  return `Edited ${new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' })}`
}
