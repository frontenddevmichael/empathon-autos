/**
 * Shared form validation helpers.
 *
 * One email rule for every form keeps the message and the behaviour the same
 * on registration, contact, pre-order, corporate and EV pages.
 */

/**
 * Pragmatic email check.
 *
 * Rules enforced (all common typos are rejected):
 * - exactly one `@`, no spaces
 * - local part: dot-separated atoms, no leading/trailing/double dots
 * - domain: dot-separated labels, each 1-63 chars, alphanumeric ends, hyphen allowed inside
 * - a real TLD of 2-63 letters
 * - total length ≤ 254 and local part ≤ 64 (RFC limits)
 *
 * It deliberately does not try to cover every exotic RFC 5322 address; it
 * accepts what customers actually type and catches the mistakes they make.
 */
export function isValidEmail(value: string): boolean {
  const email = value.trim()
  if (!email || email.length > 254) return false

  const at = email.lastIndexOf('@')
  if (at < 1 || at !== email.indexOf('@')) return false
  if (email.slice(0, at).length > 64) return false

  // Local part: atoms of allowed characters separated by single dots.
  if (!/^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/.test(email.slice(0, at))) {
    return false
  }

  // Domain: at least two labels; the last must be letters only (the TLD).
  const labels = email.slice(at + 1).split('.')
  if (labels.length < 2) return false
  if (labels.some(label => !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))) return false
  return /^[A-Za-z]{2,63}$/.test(labels[labels.length - 1])
}

/** Trim and lower-case an address before it is stored or compared. */
export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase()
}
