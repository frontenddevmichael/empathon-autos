import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase, getOtpClient, isSupabaseConfigured } from '@/lib/supabase'
import { Input, TextArea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Section } from '@/components/layout/Section'
import { PageHero } from '@/components/ui/PageHero'
import { useRateLimit } from '@/hooks/useRateLimit'
import { config } from '@/lib/config'
import { isValidEmail, normaliseEmail } from '@/lib/validation'
import styles from './KYCRegistration.module.css'

type Errors = { fullName?: string; email?: string; phone?: string; consent?: string; form?: string }

// Nigerian formats: 0XXXXXXXXXX, +234XXXXXXXXXX, 234XXXXXXXXXX
const PHONE_RE = /^(?:\+?234|0)[789][01]\d{8}$/

type RegistrationForm = {
  fullName: string
  email: string
  phone: string
  company: string
  occupation: string
  address: string
  howHeard: string
  consent: boolean
  honeypot: string
}

const EMPTY_FORM: RegistrationForm = {
  fullName: '',
  email: '',
  phone: '',
  company: '',
  occupation: '',
  address: '',
  howHeard: '',
  consent: false,
  honeypot: '',
}

const DRAFT_KEY = 'empathon.registration.draft'
const VERIFIED_KEY = 'empathon.registration.verified'
const DRAFT_TTL = 60 * 60 * 1000
const VERIFIED_TTL = 30 * 60 * 1000

/** Persist the half-filled form so a magic-link round trip does not lose it. */
function saveDraft(form: RegistrationForm) {
  try {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ form: { ...form, honeypot: '' }, savedAt: Date.now() }),
    )
  } catch {
    /* storage can be full or blocked; the form still works without it */
  }
}

function readDraft(): RegistrationForm | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { form?: Partial<RegistrationForm>; savedAt?: number }
    if (!parsed.form || typeof parsed.savedAt !== 'number') return null
    if (Date.now() - parsed.savedAt > DRAFT_TTL) {
      localStorage.removeItem(DRAFT_KEY)
      return null
    }
    return { ...EMPTY_FORM, ...parsed.form, honeypot: '' }
  } catch {
    return null
  }
}

function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
}

/** Short-lived marker so a page reload after verification does not lose it. */
function saveVerified(email: string) {
  try {
    localStorage.setItem(VERIFIED_KEY, JSON.stringify({ email, at: Date.now() }))
  } catch {
    /* ignore */
  }
}

function readVerified(): { email: string; at: number } | null {
  try {
    const raw = localStorage.getItem(VERIFIED_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { email?: string; at?: number }
    if (!parsed.email || typeof parsed.at !== 'number') return null
    if (Date.now() - parsed.at > VERIFIED_TTL) {
      localStorage.removeItem(VERIFIED_KEY)
      return null
    }
    return { email: parsed.email, at: parsed.at }
  } catch {
    return null
  }
}

function clearVerified() {
  try { localStorage.removeItem(VERIFIED_KEY) } catch { /* ignore */ }
}

function linkErrorMessage(message: string) {
  const m = message.toLowerCase()
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Too many verification emails have been requested. Wait a little, then try again — or WhatsApp us and we will register you manually.'
  }
  if (m.includes('email') && (m.includes('invalid') || m.includes('valid'))) {
    return 'That email address does not look right.'
  }
  return 'We could not send the verification link. Try again, or WhatsApp us.'
}

const WHY = [
  'First look at new stock before it goes public',
  'Personalised vehicle recommendations',
  'A record of your enquiries with our team',
  'Priority replies during opening hours',
]

export function KYCRegistration() {
  const [form, setForm] = useState<RegistrationForm>(() => ({ ...EMPTY_FORM }))
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [linkSent, setLinkSent] = useState(false)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [sendingLink, setSendingLink] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [emailVerified, setEmailVerified] = useState(false)
  const [verifiedEmail, setVerifiedEmail] = useState('')
  const { canSubmit } = useRateLimit()

  const fullNameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const consentRef = useRef<HTMLInputElement>(null)

  const navigate = useNavigate()

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm(f => ({ ...f, [key]: value }))
    if (errors[key as keyof Errors]) setErrors(p => ({ ...p, [key]: undefined }))
  }

  // Restore a recent draft and read the magic-link session from the URL hash.
  useEffect(() => {
    if (!isSupabaseConfigured()) return
    let cancelled = false

    const draft = readDraft()
    if (draft) setForm(draft)
    const verified = readVerified()
    if (verified && draft && normaliseEmail(draft.email) === verified.email) {
      setEmailVerified(true)
      setVerifiedEmail(verified.email)
    } else if (verified) {
      clearVerified()
    }

    const otp = getOtpClient()
    if (!otp) return

    ;(async () => {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
      const accessToken = hash.get('access_token')
      const refreshToken = hash.get('refresh_token')
      const hashError = hash.get('error_description') || hash.get('error')

      if (accessToken && refreshToken) {
        const { data, error } = await otp.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        if (cancelled) return
        const email = data.session?.user?.email ? normaliseEmail(data.session.user.email) : ''
        if (!error && email) {
          setForm(f => ({ ...f, email }))
          setEmailVerified(true)
          setVerifiedEmail(email)
          setLinkSent(false)
          saveVerified(email)
          saveDraft({ ...(readDraft() ?? EMPTY_FORM), email })
          // Email verified — hand the session to the main client and take the
          // buyer to their dashboard, where auctions, inventory and updates are tracked.
          await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
          await otp.auth.signOut().catch(() => {})
          navigate('/dashboard')
        } else {
          setLinkError('That verification link is invalid or has expired. Send a new one below.')
        }
      } else if (hashError) {
        setLinkError('That verification link is invalid or has expired. Send a new one below.')
      }

      if ((accessToken && refreshToken) || hashError) {
        window.history.replaceState({}, document.title, window.location.pathname)
      }
    })()

    return () => { cancelled = true }
  }, [])

  // Keep the draft current, but debounce so typing stays smooth.
  useEffect(() => {
    if (submitted) return
    const id = window.setTimeout(() => {
      if (form.fullName.trim() || form.email.trim() || form.phone.trim()) saveDraft(form)
    }, 500)
    return () => window.clearTimeout(id)
  }, [form, submitted])

  useEffect(() => {
    if (cooldown <= 0) return
    const id = window.setTimeout(() => setCooldown(c => c - 1), 1000)
    return () => window.clearTimeout(id)
  }, [cooldown])

  const changeEmail = () => {
    setEmailVerified(false)
    setVerifiedEmail('')
    setLinkSent(false)
    setLinkError(null)
    setCooldown(0)
    clearVerified()
    requestAnimationFrame(() => emailRef.current?.focus())
  }

  const sendLink = async () => {
    if (!isValidEmail(form.email)) {
      setErrors(p => ({ ...p, email: 'Enter a valid email before requesting a link.' }))
      requestAnimationFrame(() => emailRef.current?.focus())
      return
    }
    if (!isSupabaseConfigured()) {
      setLinkError('Email verification is unavailable right now.')
      return
    }
    const otp = getOtpClient()
    if (!otp) {
      setLinkError('Email verification is unavailable right now.')
      return
    }

    setSendingLink(true)
    setLinkError(null)
    try {
      saveDraft(form)
      // Remember the flow so a link that falls back to the Site URL still
      // opens the registration page, not the login page.
      try { window.localStorage.setItem('ea-auth-flow', 'register') } catch { /* private mode */ }
      const { error } = await otp.auth.signInWithOtp({
        email: normaliseEmail(form.email),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/register`,
          data: { full_name: form.fullName.trim() || undefined },
        },
      })
      if (error) {
        setLinkError(linkErrorMessage(error.message))
        return
      }
      setLinkSent(true)
      setCooldown(60)
      setErrors(p => ({ ...p, email: undefined }))
    } catch (err) {
      console.error('[KYCRegistration] Verification link failed:', err)
      setLinkError('We could not send the link. Check your connection and try again.')
    } finally {
      setSendingLink(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // Honeypot: bots fill the hidden field. Show them the same success screen
    // a real person would see, instead of a click that silently does nothing.
    if (form.honeypot) { setSubmitted(true); return }

    const next: Errors = {}
    if (!form.fullName.trim()) next.fullName = 'Please enter your full name.'
    if (!form.email.trim()) next.email = 'Please enter your email.'
    else if (!isValidEmail(form.email)) next.email = 'That email address doesn\u2019t look right.'
    else if (!emailVerified || normaliseEmail(form.email) !== verifiedEmail) {
      next.email = 'Confirm your email with the one-time link before finishing.'
    }
    const phoneDigits = form.phone.replace(/[\s\-()]/g, '')
    if (!phoneDigits) next.phone = 'Please add a phone number.'
    else if (!PHONE_RE.test(phoneDigits)) next.phone = 'Enter a valid Nigerian number, e.g. 0802 339 2388.'
    if (!form.consent) next.consent = 'Please agree to the terms to continue.'
    setErrors(next)

    // Move focus to the first invalid field so the error is never a mystery.
    const focusOrder: Array<[keyof Errors, React.RefObject<HTMLInputElement | null>]> = [
      ['fullName', fullNameRef],
      ['email', emailRef],
      ['phone', phoneRef],
      ['consent', consentRef],
    ]
    const firstInvalid = focusOrder.find(([key]) => next[key])
    if (firstInvalid) {
      requestAnimationFrame(() => firstInvalid[1].current?.focus())
      return
    }

    if (!canSubmit()) {
      setErrors({ form: 'Please wait a moment before submitting again.' })
      return
    }

    if (!isSupabaseConfigured()) {
      setErrors({ form: 'Registration is unavailable right now. Please try again later.' })
      return
    }

    setSaving(true)
    try {
      const { error } = await supabase.from('leads').insert({
        type: 'enquiry',
        name: form.fullName.trim(),
        email: normaliseEmail(form.email),
        phone: form.phone.trim(),
        company: form.company.trim() || null,
        message: `Registration. Occupation: ${form.occupation.trim() || 'N/A'}, Address: ${form.address.trim() || 'N/A'}, How heard: ${form.howHeard.trim() || 'N/A'}`,
        source_page: '/register',
      })
      if (error) {
        console.error('[KYCRegistration] Insert failed:', error.code, error.message)
        setErrors({ form: 'Registration failed to save. Please try again, or contact us if it keeps happening.' })
        return
      }
      setSubmitted(true)
      clearDraft()
      clearVerified()
    } catch (err) {
      console.error('[KYCRegistration] Unexpected error:', err)
      setErrors({ form: 'Something went wrong. Please check your connection and try again.' })
    } finally {
      setSaving(false)
    }
  }

  if (submitted) {
    return (
      <Section tone="paper" space="lg">
        <div className={styles.done}>
          <h1 className={styles.doneTitle}>You're registered.</h1>
          <p className={styles.doneText}>
            Thank you for registering with {config.company.name}. Our team will review your details and reach out shortly.
          </p>
          <div className={styles.doneActions}>
            <Link to="/inventory"><Button>Browse inventory</Button></Link>
            <Link to="/" className={styles.textLink}>Back to home</Link>
          </div>
        </div>
      </Section>
    )
  }

  return (
    <>
      <PageHero
        label="Registration"
        title="Register with Empathon"
        subtitle="A few details so we can keep you posted on stock, offers and delivery — no password, no obligation."
        images={[{ url: '/heroimg2.jpg' }]}
        overlay="left"
      />

      <Section tone="paper" space="sm">
        <div className={styles.layout}>
          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <div className={styles.honeypot} aria-hidden="true">
              <input tabIndex={-1} value={form.honeypot} onChange={e => setForm(f => ({ ...f, honeypot: e.target.value }))} />
            </div>

            <fieldset className={styles.group}>
              <legend className={styles.legend}>Personal</legend>
              <Input
                ref={fullNameRef}
                label="Full name"
                value={form.fullName}
                onChange={e => set('fullName', e.target.value)}
                error={errors.fullName}
                autoComplete="name"
              />
              <div className={styles.row}>
                <Input
                  ref={emailRef}
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={e => set('email', e.target.value)}
                  error={errors.email}
                  autoComplete="email"
                  readOnly={emailVerified}
                />
                <Input
                  ref={phoneRef}
                  label="Phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={e => set('phone', e.target.value)}
                  error={errors.phone}
                  autoComplete="tel"
                  placeholder="0802 339 2388"
                />
              </div>

              <div className={styles.verify}>
                {emailVerified ? (
                  <p className={styles.verified} role="status">
                    <span aria-hidden="true">✓</span> Email verified
                    <button type="button" className={styles.change} onClick={changeEmail}>
                      Use a different email
                    </button>
                  </p>
                ) : (
                  <>
                    <div className={styles.verifyHead}>
                      <p className={styles.verifyHint}>
                        {linkSent
                          ? `We emailed a verification link to ${form.email.trim()}.`
                          : 'Confirm this address with a one-time email link.'}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={sendLink}
                        loading={sendingLink}
                        disabled={sendingLink || cooldown > 0}
                      >
                        {cooldown > 0 ? `Resend in ${cooldown}s` : linkSent ? 'Resend link' : 'Send link'}
                      </Button>
                    </div>
                    {linkSent && !linkError && (
                      <p className={styles.verifyNote}>
                        Open the link in this browser to come back verified. It expires in 1 hour. The
                        email may say &ldquo;sign in&rdquo; &mdash; it is only confirming this address.
                      </p>
                    )}
                    {linkError && <p className={styles.error} role="alert">{linkError}</p>}
                  </>
                )}
              </div>

              <div className={styles.row}>
                <Input
                  label="Company (optional)"
                  value={form.company}
                  onChange={e => set('company', e.target.value)}
                  autoComplete="organization"
                />
                <Input
                  label="Occupation (optional)"
                  value={form.occupation}
                  onChange={e => set('occupation', e.target.value)}
                  placeholder="e.g. Business owner"
                />
              </div>
            </fieldset>

            <fieldset className={styles.group}>
              <legend className={styles.legend}>About you</legend>
              <TextArea
                label="Address (optional)"
                value={form.address}
                onChange={e => set('address', e.target.value)}
                rows={2}
                autoComplete="street-address"
              />
              <Input
                label="How did you hear about us? (optional)"
                value={form.howHeard}
                onChange={e => set('howHeard', e.target.value)}
                placeholder="e.g. Google, social media, referral"
              />
            </fieldset>

            <fieldset className={styles.group}>
              <legend className={styles.legend}>Consent</legend>
              <label className={styles.consent}>
                <input
                  ref={consentRef}
                  type="checkbox"
                  checked={form.consent}
                  onChange={e => set('consent', e.target.checked)}
                  aria-invalid={errors.consent ? true : undefined}
                  aria-describedby={errors.consent ? 'consent-error' : undefined}
                />
                <span>
                  I agree to the <Link to="/terms">Terms of Service</Link> and{' '}
                  <Link to="/privacy">Privacy Policy</Link>, and consent to {config.company.name} processing my
                  data for service delivery.
                </span>
              </label>
              {errors.consent && <p id="consent-error" className={styles.error} role="alert">{errors.consent}</p>}
            </fieldset>

            {errors.form && <p className={styles.error} role="alert">{errors.form}</p>}

            <Button type="submit" loading={saving} className={styles.submit}>Complete registration</Button>
          </form>

          <aside className={styles.aside}>
            <p className={styles.asideLabel}>Why register</p>
            <ul className={styles.why}>
              {WHY.map(item => <li key={item}>{item}</li>)}
            </ul>
            <p className={styles.asideText}>
              Browsing and enquiring never need an account — this just helps us help you faster. Questions
              before you submit? <Link to="/faq">Read our FAQs</Link> or{' '}
              <Link to="/contact">talk to us</Link>.
            </p>
          </aside>
        </div>
      </Section>
    </>
  )
}
