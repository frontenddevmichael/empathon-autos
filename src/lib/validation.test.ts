import { describe, it, expect } from 'vitest'
import { isValidEmail, normaliseEmail } from './validation'

describe('isValidEmail', () => {
  it.each([
    'buyer@empathonautos.com',
    'first.last@example.co.uk',
    'ade+lagos@example.ng',
    'o.neil@sub.domain.example.org',
    'a_b-c@example.io',
  ])('accepts %s', email => {
    expect(isValidEmail(email)).toBe(true)
  })

  it.each([
    '',
    'plainaddress',
    '@example.com',
    'buyer@',
    'buyer@@example.com',
    'buyer@example',
    'buyer@example.c',
    'buyer@.example.com',
    'buyer@example..com',
    '.buyer@example.com',
    'buyer.@example.com',
    'buy er@example.com',
    'buyer@exa mple.com',
    'buyer@-example.com',
    'buyer@example-.com',
    'buyer@example.123',
    'buyer@example.com.',
  ])('rejects %s', email => {
    expect(isValidEmail(email)).toBe(false)
  })

  it('trims surrounding whitespace', () => {
    expect(isValidEmail('  buyer@example.com  ')).toBe(true)
  })
})

describe('normaliseEmail', () => {
  it('trims and lower-cases', () => {
    expect(normaliseEmail('  Buyer@Example.COM ')).toBe('buyer@example.com')
  })
})
