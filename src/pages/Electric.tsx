import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { Input, TextArea } from '@/components/ui/Input'
import { Section } from '@/components/layout/Section'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Button } from '@/components/ui/Button'
import { PageHero } from '@/components/ui/PageHero'
import { useSiteContent, parseJsonContent, getTextContent } from '@/hooks/useSiteContent'
import { resolveHeroImage } from '@/lib/heroImage'
import { isValidEmail, normaliseEmail } from '@/lib/validation'
import styles from './Electric.module.css'

const EV_BRANDS_FALLBACK = [
  { name: 'Mercedes-Benz', logo: '/brands/mercedes.svg', models: 8, tagline: 'Luxury electric innovation' },
  { name: 'BMW', logo: '/brands/bmw.svg', models: 5, tagline: 'The ultimate electric driving machine' },
  { name: 'Tesla', logo: '/brands/tesla.svg', models: 4, tagline: 'Leading the EV revolution' },
  { name: 'Audi', logo: '/brands/audi.svg', models: 3, tagline: 'Vorsprung durch Technik' },
  { name: 'Porsche', logo: '/brands/porsche.svg', models: 2, tagline: 'Electric performance' },
  { name: 'Hyundai', logo: '/brands/hyundai.svg', models: 3, tagline: 'Smart mobility solutions' },
]

const EV_MODELS_FALLBACK = [
  { name: 'Mercedes-Benz EQS', range: '680 km', power: '516 hp', tag: 'Flagship electric saloon', price: '₦85M+', img: '/ev/mercedes-eqs.jpg' },
  { name: 'Mercedes-Benz EQE', range: '620 km', power: '288 hp', tag: 'Executive electric sedan', price: '₦65M+', img: '/ev/mercedes-eqe.jpg' },
  { name: 'BMW iX', range: '600 km', power: '516 hp', tag: 'Luxury electric SUV', price: '₦75M+', img: '/ev/bmw-ix.jpg' },
  { name: 'Tesla Model S', range: '650 km', power: '670 hp', tag: 'Performance sedan', price: '₦80M+', img: '/ev/tesla-model-s.jpg' },
  { name: 'Mercedes-Benz EQB', range: '440 km', power: '215 hp', tag: 'Electric family SUV', price: '₦55M+', img: '/ev/mercedes-eqb.jpg' },
  { name: 'BMW i4', range: '520 km', power: '335 hp', tag: 'Electric gran coupé', price: '₦60M+', img: '/ev/bmw-i4.jpg' },
]

const BRAND_LOGOS: Record<string, string> = {
  'Mercedes-Benz': '/brands/mercedes.svg',
  BMW: '/brands/bmw.svg',
  Tesla: '/brands/tesla.svg',
  Audi: '/brands/audi.svg',
  Porsche: '/brands/porsche.svg',
  Hyundai: '/brands/hyundai.svg',
}

const COST_SAVINGS_FALLBACK = [
  { title: 'Fuel', desc: 'Compared with a petrol equivalent over a year of Lagos driving.', amount: '₦2M+' },
  { title: 'Maintenance', desc: 'Fewer moving parts, no oil changes and less brake wear.', amount: '₦500K+' },
  { title: 'Time', desc: 'Charge overnight at home instead of queueing at a station.', amount: '100 hrs' },
  { title: 'Five-year cost', desc: 'Total cost of ownership against an equivalent petrol luxury car.', amount: '30–40%' },
]

const BENEFITS_FALLBACK = [
  { title: 'Long real-world range', desc: 'Most EVs do 400 to 700 km on a charge, which covers a week of Lagos driving.' },
  { title: 'Serious performance', desc: 'Instant torque, a near-silent drivetrain, and 0 to 100 in under five seconds on the flagship models.' },
  { title: 'Zero emissions', desc: 'No tailpipe emissions at all.' },
  { title: 'Technology that leads', desc: 'Hyperscreens, over-the-air updates and driver assistance that keeps improving.' },
  { title: 'Charging made simple', desc: 'Charge overnight at home or the office. We help you plan the setup.' },
  { title: 'Battery health, verified', desc: 'Every unit ships with a battery health report and care guidance.' },
  { title: 'A quiet, refined ride', desc: 'No engine noise and no gearbox lag. Just smooth acceleration.' },
  { title: 'Long-term value', desc: 'Fewer moving parts and strong resale demand in Nigeria.' },
]

type Errors = { name?: string; email?: string; phone?: string; form?: string }

const OWNERSHIP_FALLBACK = [
  {
    title: 'Charging at home',
    desc: 'A standard socket adds roughly 10–15 km per hour. A 7 kW wallbox fills most EVs overnight — we help you plan the installation before the car arrives.',
  },
  {
    title: 'Range that fits Lagos',
    desc: 'Most EVs cover 400–700 km on a charge. A typical Lagos week is 40–80 km a day, so you usually charge once or twice a week, not daily.',
  },
  {
    title: 'Lower running costs',
    desc: 'No petrol, no oil changes and far less brake wear. Electricity per kilometre is a fraction of fuel, even on generator-backed supply.',
  },
  {
    title: 'Import, duty and registration',
    desc: 'We source from Europe, the UAE and China, handle shipping and customs, and register the car in your name. Every unit arrives with a battery health report.',
  },
]

/**
 * Model photo with a branded fallback, so a third-party image that fails still
 * leaves a clean card instead of an empty frame.
 */
function ModelMedia({ src, name }: { src?: string; name: string }) {
  const [failed, setFailed] = useState(false)
  const brand = Object.keys(BRAND_LOGOS).find(b => name.toLowerCase().includes(b.toLowerCase()))

  if (!src || failed) {
    return (
      <div className={`${styles.modelMedia} ${styles.modelMediaFallback}`}>
        {brand ? (
          <img src={BRAND_LOGOS[brand]} alt="" className={styles.modelFallbackLogo} loading="lazy" />
        ) : (
          <span className={styles.modelFallbackMark} aria-hidden="true">EA</span>
        )}
      </div>
    )
  }

  return (
    <div className={styles.modelMedia}>
      <img
        src={src}
        alt={`${name} — representative image`}
        loading="lazy"
        className={styles.modelImage}
        onError={() => setFailed(true)}
      />
    </div>
  )
}

export function Electric() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', model: '', notes: '', honeypot: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [saving, setSaving] = useState(false)
  const [sent, setSent] = useState(false)
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null)

  const { content: evContent } = useSiteContent('ev')

  // A CMS row that saved malformed JSON must degrade to the fallback list,
  // never to a non-array that crashes .map().
  const pickList = <T,>(value: T[], fallback: T[]): T[] => (Array.isArray(value) ? value : fallback)
  const evBrands = pickList(parseJsonContent(evContent, 'ev_brands', EV_BRANDS_FALLBACK), EV_BRANDS_FALLBACK)
  const evModels = pickList(parseJsonContent(evContent, 'ev_models', EV_MODELS_FALLBACK), EV_MODELS_FALLBACK)
  const costSavings = pickList(parseJsonContent(evContent, 'cost_savings', COST_SAVINGS_FALLBACK), COST_SAVINGS_FALLBACK)
  const benefits = pickList(parseJsonContent(evContent, 'benefits', BENEFITS_FALLBACK), BENEFITS_FALLBACK)
  // CMS: page key "ev", title "hero_image".
  const heroImage = resolveHeroImage('ev', getTextContent(evContent, 'hero_image'), '/hero-ev.jpg')

  // Brand tiles used to claim fixed model counts that didn't exist — Audi,
  // Porsche and Hyundai filtered to zero cards. Count the models for real.
  const countFor = (brandName: string) =>
    evModels.filter(m => m.name.toLowerCase().includes(brandName.toLowerCase())).length

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.honeypot) return

    const next: Errors = {}
    if (!form.name.trim()) next.name = 'Please enter your name.'
    if (!form.email.trim()) next.email = 'Please enter your email.'
    else if (!isValidEmail(form.email)) next.email = 'That email address doesn\u2019t look right.'
    if (!form.phone.trim()) next.phone = 'Please add a phone number.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    if (!isSupabaseConfigured()) {
      setErrors({ form: 'The form is unavailable right now. Please call or email us instead.' })
      return
    }
    setSaving(true)
    const { error } = await supabase.from('leads').insert({
      type: 'ev-enquiry',
      name: form.name.trim(),
      email: normaliseEmail(form.email),
      phone: form.phone.trim(),
      message: `EV enquiry. Model: ${form.model.trim() || 'Any'}. ${form.notes.trim()}`.trim(),
      source_page: '/ev',
    })
    setSaving(false)
    if (error) { setErrors({ form: 'We couldn\u2019t submit that. Please try again.' }); return }
    setSent(true)
  }

  const reset = () => {
    setForm({ name: '', email: '', phone: '', model: '', notes: '', honeypot: '' })
    setErrors({})
    setSent(false)
  }

  const filteredModels = selectedBrand
    ? evModels.filter(m => m.name.toLowerCase().includes(selectedBrand.toLowerCase()))
    : evModels

  return (
    <>
      <PageHero
        label="Electric"
        title="Electric cars, sourced properly."
        subtitle="We import premium EVs, inspect them, and hand them over with a battery report and honest charging advice."
        images={[{ url: heroImage }]}
        overlay="left"
      />

      {evBrands.length > 0 && (
      <Section tone="paper" space="sm">
        <SectionHeader
          label="Our EV partners"
          title="Brands we source"
          desc="Pick a badge to narrow the models below."
        />
        <div className={styles.brandRow}>
          {evBrands.map(brand => {
            const logo = brand.logo || BRAND_LOGOS[brand.name]
            const active = selectedBrand === brand.name
            return (
              <button
                key={brand.name}
                type="button"
                aria-pressed={active}
                className={`${styles.brandTile} ${active ? styles.brandTileOn : ''}`}
                onClick={() => setSelectedBrand(active ? null : brand.name)}
              >
                {logo ? (
                  <img src={logo} alt="" className={styles.brandLogo} loading="lazy" />
                ) : (
                  <span className={styles.brandMark} aria-hidden="true">{brand.name.charAt(0)}</span>
                )}
                <span className={styles.brandText}>
                  <span className={styles.brandName}>{brand.name}</span>
                  {countFor(brand.name) > 0 ? (
                    <span className={styles.brandCount}>{countFor(brand.name)} {countFor(brand.name) === 1 ? 'model' : 'models'}</span>
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
      </Section>
      )}

      {costSavings.length > 0 && (
      <Section tone="navy" space="sm">
        <div className={styles.savingsHead}>
          <p className={styles.kicker}>Running costs</p>
          <h2 className={styles.savingsTitle}>What you save by going electric</h2>
        </div>
        <dl className={styles.savings}>
          {costSavings.map(saving => (
            <div key={saving.title} className={styles.saving}>
              <dt className={styles.savingLabel}>{saving.title}</dt>
              <dd className={styles.savingAmount}>{saving.amount}</dd>
              <p className={styles.savingDesc}>{saving.desc}</p>
            </div>
          ))}
        </dl>
        <p className={styles.savingsNote}>
          Estimates for a typical Lagos owner. <Link to="/contact">Ask us to work it out for your usage</Link>.
        </p>
      </Section>
      )}

      <Section tone="paper" space="md">
        <SectionHeader
          label="Available models"
          title={selectedBrand ? `${selectedBrand} models` : 'A taste of what we can source'}
          desc={
            selectedBrand
              ? "Can't see the exact spec? Tell us what you want and we'll find it."
              : 'Pick a brand above, or ask us about any model.'
          }
        />

        {filteredModels.length === 0 ? (
          <p className={styles.empty}>
            No models listed for {selectedBrand}. <Link to="/contact">Tell us what you're after</Link> and we'll source it.
          </p>
        ) : (
          <div className={`scroll-reveal stagger-fade-in ${styles.models}`}>
            {filteredModels.map(m => (
              <Link to="/contact" key={m.name} className={styles.model}>
                <ModelMedia src={m.img} name={m.name} />
                <div className={styles.modelBody}>
                  <p className={styles.modelTag}>{m.tag}</p>
                  <h3 className={styles.modelName}>{m.name}</h3>
                  <p className={styles.modelSpecs}>
                    <span>{m.range}</span>
                    <span>{m.power}</span>
                  </p>
                  <p className={styles.modelPrice}>{m.price}</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <p className={styles.photoCredit}>
          Representative model photos, not current stock.{' '}
          <a href="/ev/CREDITS.md" target="_blank" rel="noreferrer">Photo credits</a>.
        </p>
      </Section>

      <Section tone="paper" space="md">
        <div className={styles.ownership}>
          <div>
            <SectionHeader
              label="Owning an EV here"
              title="What electric ownership actually looks like in Nigeria"
              desc="No hype: the practical parts — charging, range, servicing and paperwork."
            />
            <dl className={styles.ownershipList}>
              {OWNERSHIP_FALLBACK.map(item => (
                <div key={item.title} className={styles.ownershipItem}>
                  <dt className={styles.ownershipTitle}>{item.title}</dt>
                  <dd className={styles.ownershipDesc}>{item.desc}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={styles.ownershipMedia}>
            <img
              src="/hero-ev.jpg"
              alt="An electric vehicle at the Empathon Autos showroom"
              className={styles.ownershipImage}
              loading="lazy"
            />
          </div>
        </div>
      </Section>

      {benefits.length > 0 && (
      <Section tone="warm" space="sm">
        <SectionHeader
          label="Why electric"
          title="The case for it"
          desc="The short version: fewer parts to service, cheaper running costs, and a much quieter morning."
        />
        <ul className={styles.benefits}>
          {benefits.map(b => (
            <li key={b.title} className={styles.benefit}>
              <h3 className={styles.benefitTitle}>{b.title}</h3>
              <p className={styles.benefitDesc}>{b.desc}</p>
            </li>
          ))}
        </ul>
      </Section>
      )}

      <Section tone="paper" space="md">
        <div className={styles.enquiry} id="enquiry">
          <SectionHeader
            label="EV enquiry"
            title="Interested in an EV?"
            desc="Tell us the model you have in mind and we'll source it, charging advice included."
          />

          {sent ? (
            <div className={styles.success} role="status">
              <h2 className={styles.successTitle}>Enquiry received.</h2>
              <p className={styles.successBody}>
                Our team will reach you at {form.email} shortly with options and next steps.
              </p>
              <Button variant="secondary" size="sm" onClick={reset}>Send another enquiry</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              <div className={styles.honeypot} aria-hidden="true">
                <input tabIndex={-1} value={form.honeypot} onChange={e => setForm(f => ({ ...f, honeypot: e.target.value }))} />
              </div>
              <div className={styles.formRow}>
                <Input
                  label="Name"
                  value={form.name}
                  onChange={e => { setForm(f => ({ ...f, name: e.target.value })); if (errors.name) setErrors(p => ({ ...p, name: undefined })) }}
                  error={errors.name}
                  autoComplete="name"
                />
                <Input
                  label="Phone"
                  type="tel"
                  value={form.phone}
                  onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); if (errors.phone) setErrors(p => ({ ...p, phone: undefined })) }}
                  error={errors.phone}
                  autoComplete="tel"
                />
              </div>
              <Input
                label="Email"
                type="email"
                value={form.email}
                onChange={e => { setForm(f => ({ ...f, email: e.target.value })); if (errors.email) setErrors(p => ({ ...p, email: undefined })) }}
                error={errors.email}
                autoComplete="email"
              />
              <Input
                label="Model of interest"
                value={form.model}
                onChange={e => setForm(f => ({ ...f, model: e.target.value }))}
                placeholder="e.g. Mercedes-Benz EQS 450"
              />
              <TextArea
                label="Notes"
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={3}
                placeholder="Budget, colour, timing…"
              />
              {errors.form && <p className={styles.formError} role="alert">{errors.form}</p>}
              <Button type="submit" loading={saving} className={styles.submit}>Request enquiry</Button>
            </form>
          )}
        </div>
      </Section>
    </>
  )
}

export default Electric
