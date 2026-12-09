import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string
const isPlaceholder = (v: string) => !v || v.includes('your-project') || v.includes('your-') || v.includes('XXXXX')

const missingEnv = isPlaceholder(supabaseUrl) || isPlaceholder(supabaseAnonKey)

/**
 * Check if Supabase environment variables are configured.
 * Components can call this to show a graceful error UI instead of crashing.
 */
export function isSupabaseConfigured(): boolean {
  return !missingEnv
}

if (missingEnv) {
  console.error(
    '[Empathon Autos] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
    'Supabase features will be unavailable. Copy .env.example to .env and fill in your credentials.'
  )
}

/**
 * Lazy-initialized client — safe to call even when env vars are missing.
 * Operations will fail gracefully at runtime instead of crashing the app at import time.
 */
export function getSupabaseClient() {
  if (missingEnv) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
  }
  return supabase
}

/**
 * Main client. `detectSessionInUrl` is off because the only email-link flow is
 * the public registration verification, which uses a separate in-memory client
 * below. That keeps a registration link from replacing an admin session that is
 * already open in the same browser.
 */
export const supabase = missingEnv
  ? (null as unknown as ReturnType<typeof createClient>)
  : createClient(supabaseUrl, supabaseAnonKey, {
      auth: { detectSessionInUrl: false },
    })

let otpClient: SupabaseClient | null = null

/**
 * In-memory client for registration email verification. It never persists a
 * session, so verifying an address does not sign the visitor in or disturb the
 * admin session. The caller reads the access/refresh tokens from the magic-link
 * hash and passes them to `setSession`.
 */
export function getOtpClient(): SupabaseClient | null {
  if (missingEnv) return null
  if (!otpClient) {
    otpClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  }
  return otpClient
}

/**
 * Safe version exports a noop client wrapper when env is missing.
 * Components that use supabase directly should check isSupabaseConfigured() first.
 */
export function createSafeClient() {
  if (missingEnv) {
    return new Proxy({} as ReturnType<typeof createClient>, {
      get() { return async () => ({ data: null, error: new Error('Supabase not configured') }) },
    })
  }
  return supabase
}