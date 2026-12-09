import styles from './VehicleImageFallback.module.css'

interface VehicleImageFallbackProps {
  /** What the frame represents, for screen readers. */
  label?: string
}

/**
 * Neutral branded tile for a listing without a usable photograph.
 *
 * Deliberately text-free: a "Photo coming soon" label made the lot look
 * unfinished. The monogram keeps the frame looking intentional while a real
 * photo is sourced.
 */
export function VehicleImageFallback({ label = 'Vehicle photo unavailable' }: VehicleImageFallbackProps) {
  return (
    <div className={styles.fallback} role="img" aria-label={label}>
      <span className={styles.glow} aria-hidden="true" />
      <span className={styles.monogram} aria-hidden="true">EA</span>
    </div>
  )
}
