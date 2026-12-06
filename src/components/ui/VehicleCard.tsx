import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Vehicle } from '@/types'
import { formatPrice, mileageLabel } from '@/lib/format'
import { Badge } from './Badge'
import { VehicleImageFallback } from './VehicleImageFallback'
import styles from './VehicleCard.module.css'

const statusBadge: Record<string, 'available' | 'pre-order' | 'sold' | 'draft' | 'live'> = {
  'walk-in': 'available', 'pre-order': 'pre-order', 'sold': 'sold',
  'in-auction': 'live', 'draft': 'draft', 'published': 'available',
}

const statusLabel: Record<string, string> = {
  'walk-in': 'Available',
  'pre-order': 'Pre-order',
  'sold': 'Sold',
  'in-auction': 'In auction',
  'draft': 'Coming soon',
  'published': 'Available',
}

const transmissionLabel: Record<string, string> = {
  automatic: 'Automatic',
  manual: 'Manual',
  'semi-automatic': 'Semi-automatic',
}

interface VehicleCardProps {
  vehicle: Vehicle
}

/**
 * The vehicle card. The photograph, the title and the "View details" link go
 * to the listing — the rest of the card is plain content, so a stray click on
 * the price or the badge never navigates away.
 */
export function VehicleCard({ vehicle }: VehicleCardProps) {
  const [broken, setBroken] = useState(false)
  const img = vehicle.media?.find(m => m.is_primary) ?? vehicle.media?.[0]
  const href = `/inventory/${vehicle.id}`
  const name = `${vehicle.make} ${vehicle.model}`
  const spec = [vehicle.year || null, mileageLabel(vehicle.mileage), transmissionLabel[vehicle.transmission]]
    .filter(Boolean)
    .join(' · ')

  return (
    <article className={styles.card}>
      {/* Decorative duplicate of the title link: hidden from the a11y tree
          so screen readers don't announce the same destination twice. */}
      <Link to={href} className={styles.media} tabIndex={-1} aria-hidden="true">
        {img && !broken ? (
          <img
            src={img.url}
            alt=""
            className={styles.image}
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
          />
        ) : (
          <VehicleImageFallback label={`${name} — photo unavailable`} />
        )}
      </Link>

      <div className={styles.body}>
        <div className={styles.head}>
          <h3 className={styles.name}>
            <Link to={href}>{name}</Link>
          </h3>
          <Badge
            variant={statusBadge[vehicle.status] || 'draft'}
            label={statusLabel[vehicle.status]}
          />
        </div>
        <p className={styles.spec}>{spec}</p>
        <p className={styles.price}>{formatPrice(vehicle.price)}</p>
        <Link to={href} className={styles.cta}>View details</Link>
      </div>
    </article>
  )
}
