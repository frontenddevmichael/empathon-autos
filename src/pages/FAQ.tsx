import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Section } from '@/components/layout/Section'
import { PageHero } from '@/components/ui/PageHero'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Button } from '@/components/ui/Button'
import { config } from '@/lib/config'
import styles from './FAQ.module.css'

interface QA {
  q: string
  a: ReactNode
}

const NIN_QUESTIONS: QA[] = [
  {
    q: 'Do I need a NIN to browse or enquire?',
    a: (
      <p>
        No. Browsing the inventory, asking a question or booking a viewing never needs a National
        Identification Number. We only ask for identification once you decide to buy or register a vehicle.
      </p>
    ),
  },
  {
    q: 'When is a NIN or ID actually required?',
    a: (
      <p>
        At the point of purchase, registration and ownership transfer. Nigerian vehicle registration and
        transfer rules require the buyer&rsquo;s identity to be verified, so we collect a valid NIN slip (or
        another accepted government ID) then — not before.
      </p>
    ),
  },
  {
    q: 'What exactly do you collect, and why?',
    a: (
      <>
        <p>At the buying stage we collect only what the paperwork needs:</p>
        <ol>
          <li>Your full legal name and contact details.</li>
          <li>A valid government ID (NIN slip, passport or driver&rsquo;s licence).</li>
          <li>The vehicle and payment details for the transaction.</li>
        </ol>
        <p>
          This lets us register and transfer the vehicle in your name and protects both sides from fraud.
          We never ask for your NIN on a public enquiry form.
        </p>
      </>
    ),
  },
  {
    q: 'How is my ID information stored?',
    a: (
      <p>
        Identity documents are handled separately from ordinary enquiry messages, with access limited to the
        team members completing your transaction. We do not post them publicly, sell them, or share them with
        third parties beyond the registration authority that requires them. You can ask us to delete copies
        once your transaction and any legal retention period are complete.
      </p>
    ),
  },
  {
    q: 'Can I buy through a company instead?',
    a: (
      <p>
        Yes. Company purchases use the company&rsquo;s registration documents and the authorised signatory&rsquo;s
        ID. <Link to="/corporate">Corporate sales</Link> can walk you through the exact list.
      </p>
    ),
  },
]

const AUCTION_QUESTIONS: QA[] = [
  {
    q: 'How do I take part in an auction?',
    a: (
      <>
        <ol>
          <li>Register your interest and verify your identity with our team.</li>
          <li>We give you access to the lot details: photos, condition report, guide price and close time.</li>
          <li>Inspect the vehicle at our Ikeja showroom, or ask for a walkaround video.</li>
          <li>Place your bid before the lot closes. The highest bid at close wins, subject to the reserve price.</li>
          <li>We invoice the winner, confirm payment, then arrange collection or delivery.</li>
        </ol>
      </>
    ),
  },
  {
    q: 'What is a reserve price?',
    a: (
      <p>
        A reserve is the confidential minimum the seller will accept. If bidding does not reach it, the lot may
        close without a sale. The guide price shown on each lot is an indication, not a guarantee.
      </p>
    ),
  },
  {
    q: 'Is there a deposit to bid?',
    a: (
      <p>
        Where a deposit is required, the amount and refund rules are stated on the lot page before you bid. We
        do not add hidden charges after the hammer falls.
      </p>
    ),
  },
  {
    q: 'What happens after I win?',
    a: (
      <p>
        We confirm the result, send an invoice with the final price and any fees listed on the lot, and agree a
        payment window. Once payment clears, you collect from Ikeja or we arrange delivery. Ownership documents
        are prepared in your name.
      </p>
    ),
  },
  {
    q: 'Are auctions running right now?',
    a: (
      <p>
        Auctions are invitation-only while we prepare the first lots. <Link to="/register">Register</Link> or{' '}
        <Link to="/contact">contact us</Link> and we will tell you first when a lot goes live. In the meantime,
        every car in the <Link to="/inventory">inventory</Link> is available to buy directly.
      </p>
    ),
  },
]

const BUYING_QUESTIONS: QA[] = [
  {
    q: 'How do I reserve a car I like?',
    a: (
      <p>
        Send an enquiry from the vehicle page or WhatsApp us. We will confirm availability, arrange a viewing
        and explain the deposit and payment steps. A car is only marked reserved once we confirm it with you.
      </p>
    ),
  },
  {
    q: 'Can I inspect before paying?',
    a: (
      <p>
        Yes. Every in-stock car can be inspected at our showroom at {config.company.address}. For imports and
        pre-orders we share photos, videos and the inspection report before you commit.
      </p>
    ),
  },
  {
    q: 'Do you deliver outside Lagos?',
    a: (
      <p>
        Yes, nationwide delivery can be arranged. The cost depends on the destination and is quoted before you
        pay. <Link to="/contact">Talk to us</Link> with your location.
      </p>
    ),
  },
]

function QuestionList({ items }: { items: QA[] }) {
  return (
    <div className={styles.list}>
      {items.map(item => (
        <details key={item.q} className={styles.item}>
          <summary className={styles.summary}>{item.q}</summary>
          <div className={styles.answer}>{item.a}</div>
        </details>
      ))}
    </div>
  )
}

export function FAQ() {
  // Deep links like /faq#nin arrive after the lazy route mounts; wait for the
  // global "scroll to top" pass, then jump to the requested section.
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) return
    const timer = window.setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <>
      <PageHero
        label="Help"
        title="NIN, auctions and how buying works"
        subtitle="Plain answers to the questions we get most — before you spend a naira or share a document."
        images={[{ url: '/hero-contact.jpg' }]}
        overlay="left"
      />

      <Section tone="paper" space="md" id="nin">
        <SectionHeader
          label="Identity checks"
          title="The NIN process, explained"
          desc="What we ask for, when we ask for it, and why."
        />
        <QuestionList items={NIN_QUESTIONS} />
      </Section>

      <Section tone="warm" space="md" id="auctions">
        <SectionHeader
          label="Auctions"
          title="How an Empathon auction works"
          desc="From registering to collecting the keys."
        />
        <QuestionList items={AUCTION_QUESTIONS} />
      </Section>

      <Section tone="paper" space="md" id="buying">
        <SectionHeader label="Buying" title="Payment, inspection and delivery" />
        <QuestionList items={BUYING_QUESTIONS} />
      </Section>

      <Section tone="navy" space="md">
        <div className={styles.cta}>
          <h2 className={styles.ctaTitle}>Still have a question?</h2>
          <p className={styles.ctaText}>Ask us directly — no scripts, no pressure.</p>
          <div className={styles.ctaActions}>
            <Link to="/contact"><Button variant="white">Send an enquiry</Button></Link>
            <a
              href={config.whatsapp.getDeepLink('Hi Empathon Autos! I have a question about buying.')}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.ctaLink}
            >
              WhatsApp us
            </a>
          </div>
        </div>
      </Section>
    </>
  )
}

export default FAQ
