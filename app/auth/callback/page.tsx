'use client'

import { useEffect, useState } from 'react'
import { getBrowserSupabase } from '@/lib/supabase'

export default function AuthCallbackPage() {
  const [message, setMessage] = useState('Confirming your email…')

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('code')
    const supabase = getBrowserSupabase()
    if (!code || !supabase) {
      setMessage('This confirmation link is invalid or expired. Return to Playbooks and try again.')
      return
    }
    void supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) {
        setMessage('This confirmation link is invalid or expired. Return to Playbooks and try again.')
        return
      }
      window.location.replace('/')
    })
  }, [])

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <p role="status" className="max-w-md text-center text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
    </main>
  )
}
