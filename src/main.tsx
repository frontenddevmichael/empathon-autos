import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'
import { initSentry } from './lib/sentry'

// Initialize error monitoring — no-op if VITE_SENTRY_DSN is not set
initSentry()

// Supabase magic links fall back to the Site URL when the redirect target is
// not on the project's allow-list. Forward any auth hash to a page that can
// consume it, respecting the flow (login or registration) that asked for it.
const authHash = window.location.hash
const authPaths = new Set(['/login', '/register'])
if (
  (authHash.includes('access_token=') || authHash.includes('error=')) &&
  !authPaths.has(window.location.pathname)
) {
  let flow = 'login'
  try {
    const saved = window.localStorage.getItem('ea-auth-flow')
    if (saved === 'register' || saved === 'login') flow = saved
  } catch {
    // localStorage unavailable (private mode) — login is a safe default.
  }
  window.location.replace(`/${flow}${authHash}`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)