import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Section } from '@/components/layout/Section'
import { PageHero } from '@/components/ui/PageHero'
import { isValidEmail, normaliseEmail } from '@/lib/validation'
import styles from './Login.module.css'

type Errors = { email?: string; form?: string }

function linkErrorMessage(message: string) {
  const m = message.toLowerCase()
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Too many login attempts. Wait a little, then try again — or WhatsApp us and we will help you.'
  }
  if (m.includes('email') && (m.includes('invalid') || m.includes('valid'))) {
    return 'That email address does not look right.'
  }
  return 'We could not send the login link. Try again, or WhatsApp us.'
}

export function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const id = window.setTimeout(() => setCooldown(c => c - 1), 1000)
    return () => window.clearTimeout(id)
  }, [cooldown])

  // A login link lands here with the auth tokens in the hash; hand them to the
  // main client and take the buyer to their dashboard.
  useEffect(() => {
    let cancelled = false
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const accessToken = hash.get('access_token')
    const refreshToken = hash.get('refresh_token')
    const hashError = hash.get('error_description') || hash.get('error')

    if (accessToken && refreshToken) {
      ;(async () => {
        const { data, error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        if (cancelled) return
        const sessionEmail = data.session?.user?.email ? normaliseEmail(data.session.user.email) : ''
        window.history.replaceState({}, document.title, window.location.pathname)
        if (!error && sessionEmail) {
          navigate('/dashboard')
          return
        }
        setLinkError('That login link is invalid or has expired. Send a new one below.')
      })()
    } else if (hashError) {
      setLinkError('That login link is invalid or has expired. Send a new one below.')
      window.history.replaceState({}, document.title, window.location.pathname)
    }

    return () => { cancelled = true }
  }, [navigate])

  const sendLink = async () => {
    if (!isValidEmail(email)) {
      setErrors(p => ({ ...p, email: 'Enter a valid email before requesting a link.' }))
      return
    }
    if (!isSupabaseConfigured()) {
      setLinkError('Sign-in is unavailable right now.')
      return
    }
    setSending(true)
    setLinkError(null)
    try {
      // Remember the flow so a link that falls back to the Site URL still
      // opens the login page, not the registration page.
      try { window.localStorage.setItem('ea-auth-flow', 'login') } catch { /* private mode */ }
      const { error } = await supabase.auth.signInWithOtp({
        email: normaliseEmail(email),
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          shouldCreateUser: true,
          data: { full_name: email.split('@')[0] ?? '' },
        },
      })
      if (error) {
        setLinkError(linkErrorMessage(error.message))
        return
      }
      setSent(true)
      setCooldown(60)
    } catch (err) {
      console.error('[Login] Send failed:', err)
      setLinkError('We could not send the link. Try again, or WhatsApp us.')
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      setErrors(p => ({ ...p, email: 'Enter your email.' }))
      return
    }
    if (!isValidEmail(email)) {
      setErrors(p => ({ ...p, email: 'That email address does not look right.' }))
      return
    }
    await sendLink()
  }

  return (
    <>
      <PageHero
        label="Account"
        title="Welcome back"
        subtitle="Sign in to manage your buyer record, auctions and updates."
        images={[{ url: '/heroimg2.jpg' }]}
        overlay="left"
      />

      <Section tone="paper" space="sm">
        <div className={styles.layout}>
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.group}>
              <legend className={styles.legend}>Sign in</legend>
              <p className={styles.hint}>Enter your email and we&apos;ll send a one-time login link.</p>
              <Input
                ref={emailRef}
                label="Email"
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: undefined })) }}
                error={errors.email}
                autoComplete="email"
              />
              <div className={styles.verify}>
                <div className={styles.verifyHead}>
                  <p className={styles.verifyHint}>
                    {sent ? `We emailed a login link to ${email.trim()}.` : 'Confirm this address with a one-time email link.'}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => { void sendLink() }}
                    loading={sending}
                    disabled={sending || cooldown > 0}
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : sent ? 'Resend link' : 'Send link'}
                  </Button>
                </div>
                {sent && !linkError && (
                  <p className={styles.verifyNote}>
                    Open the link in this browser to sign in. It expires in 1 hour. The email may say &ldquo;sign in&rdquo; &mdash; it is only confirming this address.
                  </p>
                )}
                {linkError && <p className={styles.error} role="alert">{linkError}</p>}
              </div>
            </div>
          </form>
        </div>
      </Section>
    </>
  )
}
