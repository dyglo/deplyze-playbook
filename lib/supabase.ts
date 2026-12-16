import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null
  return { url, key }
}

export function createSupabase(): SupabaseClient | null {
  const env = supabaseEnv()
  if (!env) return null
  return createClient(env.url, env.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  })
}

let browser: SupabaseClient | null | undefined

export function getBrowserSupabase() {
  if (browser !== undefined) return browser
  browser = createSupabase()
  return browser
}
