import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'
import { initSentry } from './lib/sentry'

// Initialize error monitoring — no-op if VITE_SENTRY_DSN is not set
initSentry()

// Supabase magic links fall back to the Site URL. Forward any auth hash to the
// registration page so the in-memory verification client can read it.
const authHash = window.location.hash
if ((authHash.includes('access_token=') || authHash.includes('error=')) && window.location.pathname !== '/register') {
  window.location.replace(`/register${authHash}`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)