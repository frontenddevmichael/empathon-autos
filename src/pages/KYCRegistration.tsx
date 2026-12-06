import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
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

const WHY = [
  'First look at new stock before it goes public',
  'Personalised vehicle recommendations',
  'A record of your enquiries with our team',
  'Priority replies during opening hours',
]

export function KYCRegistration() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    company: '',
    occupation: '',
    address: '',
    howHeard: '',
    consent: false,
    honeypot: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const { canSubmit } = useRateLimit()

  const fullNameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const consentRef = useRef<HTMLInputElement>(null)

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm(f => ({ ...f, [key]: value }))
    if (errors[key as keyof Errors]) setErrors(p => ({ ...p, [key]: undefined }))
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
              about what we ask for? <Link to="/faq#nin">Read how verification works</Link> or{' '}
              <Link to="/contact">talk to us</Link> before you submit.
            </p>
          </aside>
        </div>
      </Section>
    </>
  )
}
