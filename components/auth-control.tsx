'use client'

import { FormEvent, useState } from 'react'
import { LogIn, LogOut, X } from 'lucide-react'
import { useStore } from '@/lib/store'

export function AuthControl() {
  const {
    currentUser,
    isAdmin,
    authOpen,
    setAuthOpen,
    signIn,
    signUp,
    signOut,
  } = useStore()
  const [isSignup, setIsSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setPending(true)
    try {
      if (isSignup) setNotice(await signUp(email.trim(), password))
      else await signIn(email.trim(), password)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Try again.')
    } finally {
      setPending(false)
    }
  }

  const close = () => {
    if (pending) return
    setAuthOpen(false)
    setError('')
    setNotice('')
  }

  return (
    <>
      {currentUser ? (
        <div className="flex items-center gap-2">
          <span className="hidden max-w-40 truncate text-xs text-muted-foreground sm:block" title={currentUser.email}>
            {isAdmin ? 'Admin' : 'Visitor'} · {currentUser.email}
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex h-9 items-center gap-2 rounded-full border border-border px-3 text-sm font-medium text-foreground hover:bg-muted"
          >
            <LogOut className="size-4" aria-hidden />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAuthOpen(true)}
          className="flex h-9 items-center gap-2 rounded-full border border-border px-3 text-sm font-medium text-foreground hover:bg-muted"
        >
          <LogIn className="size-4" aria-hidden />
          Log in / Sign up
        </button>
      )}

      {authOpen && !currentUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
            className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="auth-title" className="text-xl font-semibold text-foreground">
                  {isSignup ? 'Create your account' : 'Welcome back'}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Sign in to view and download playbooks. Only the confirmed admin account can edit.
                </p>
              </div>
              <button type="button" onClick={close} aria-label="Close sign in dialog" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="size-4" />
              </button>
            </div>

            <form className="flex flex-col gap-4" onSubmit={submit}>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                Email
                <input
                  type="email"
                  autoFocus
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
                Password
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </label>

              {error && <p role="alert" className="text-sm text-loss">{error}</p>}
              {notice && <p role="status" className="text-sm leading-relaxed text-foreground">{notice}</p>}

              <button
                type="submit"
                disabled={pending}
                className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
              >
                {pending ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              {isSignup ? 'Already registered?' : 'New to Playbooks?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsSignup((value) => !value)
                  setError('')
                  setNotice('')
                }}
                className="font-medium text-foreground underline underline-offset-4"
              >
                {isSignup ? 'Sign in' : 'Create an account'}
              </button>
            </p>
          </section>
        </div>
      )}
    </>
  )
}
