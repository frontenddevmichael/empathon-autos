import { describe, it, expect } from 'vitest'
import { toggleFacet, sanitizeSearch, sortVehicles } from './inventory'

describe('toggleFacet', () => {
  it('selects an option when nothing is selected', () => {
    expect(toggleFacet('', 'Mercedes Benz')).toBe('Mercedes Benz')
  })

  it('switches to a different option', () => {
    expect(toggleFacet('Mercedes Benz', 'Lexus')).toBe('Lexus')
  })

  it('clears the facet when the selected option is tapped again', () => {
    expect(toggleFacet('Mercedes Benz', 'Mercedes Benz')).toBe('')
  })
})

describe('sanitizeSearch', () => {
  it('removes PostgREST operators and wildcards', () => {
    expect(sanitizeSearch('  GLE,(350)%_  ')).toBe('GLE 350')
  })

  it('collapses whitespace', () => {
    expect(sanitizeSearch('Toyota   Highlander')).toBe('Toyota Highlander')
  })
})

describe('sortVehicles', () => {
  const cars = [
    { id: 'a', price: 0, year: 2015 },
    { id: 'b', price: 34_000_000, year: 2016 },
    { id: 'c', price: 14_350_000, year: 2011 },
  ]

  it('sorts by price while keeping "price on request" last', () => {
    expect(sortVehicles(cars, 'price-asc').map(c => c.id)).toEqual(['c', 'b', 'a'])
    expect(sortVehicles(cars, 'price-desc').map(c => c.id)).toEqual(['b', 'c', 'a'])
  })

  it('sorts by year, newest first', () => {
    expect(sortVehicles(cars, 'year').map(c => c.id)).toEqual(['b', 'a', 'c'])
  })
})
