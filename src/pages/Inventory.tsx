import { useEffect, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { useMounted } from '@/hooks/useMounted'
import type { Vehicle, VehicleMedia } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { VehicleCard } from '@/components/ui/VehicleCard'
import { PageHero } from '@/components/ui/PageHero'
import { Container } from '@/components/layout/Container'
import { VehicleCardSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { buildFacets, sortVehicles, sanitizeSearch, toggleFacet, type Facets, type FacetSource } from '@/lib/inventory'
import styles from './Inventory.module.css'
import { config } from '@/lib/config'

const PAGE_SIZE = 12
const MAX_WITH_FILTERS = 200

const BODY_LABELS: Record<string, string> = {
  sedan: 'Sedan', suv: 'SUV', hatchback: 'Hatchback', coupe: 'Coupe',
  pickup: 'Pickup', truck: 'Truck', wagon: 'Wagon', van: 'Van',
  convertible: 'Convertible',
}
const CONDITION_LABELS: Record<string, string> = {
  new: 'New', used: 'Used', 'certified-pre-owned': 'Certified pre-owned',
}
const STATUS_LABELS: Record<string, string> = {
  'walk-in': 'In stock', 'pre-order': 'Pre-order', reserved: 'Reserved',
}
const YEAR_RANGES = [
  { value: '2024-2026', label: '2024-2026' },
  { value: '2022-2023', label: '2022-2023' },
  { value: '2020-2021', label: '2020-2021' },
  { value: '2018-2019', label: '2018-2019' },
  { value: '2015-2017', label: '2015-2017' },
  { value: '0-2014', label: '2014 & older' },
]
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest listed' },
  { value: 'year', label: 'Year: newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
]

function capitalise(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

interface FacetProps {
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}

function Facet({ label, options, value, onChange }: FacetProps) {
  return (
    <div className={styles.facet} role="group" aria-label={label}>
      <span className={styles.facetLabel}>{label}</span>
      <div className={styles.chips}>
        {/* A selected chip clears itself when tapped again, and an explicit
            "All" chip appears while the facet is active. That lets a buyer drop
            one filter (say Make) and keep the others (say SUV), instead of
            being forced to switch it to a different value. */}
        {value && (
          <button type="button" className={styles.chip} onClick={() => onChange('')}>
            All
          </button>
        )}
        {options.filter(option => option.value !== '').map(option => (
          <button
            key={option.value || 'all'}
            type="button"
            aria-pressed={value === option.value}
            className={value === option.value ? styles.chipOn : styles.chip}
            onClick={() => onChange(toggleFacet(value, option.value))}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Inventory() {
  const mounted = useMounted()
  const [searchParams, setSearchParams] = useSearchParams()
  const [vehicles, setVehicles] = useState<(Vehicle & { media: VehicleMedia[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [loadedAll, setLoadedAll] = useState(false)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [make, setMake] = useState(searchParams.get('make') || '')
  const [bodyType, setBodyType] = useState('')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '')
  const [fuelType, setFuelType] = useState('')
  const [transmission, setTransmission] = useState('')
  const [condition, setCondition] = useState('')
  const [yearRange, setYearRange] = useState('')
  const [exteriorColour, setExteriorColour] = useState('')
  const [interiorColour, setInteriorColour] = useState('')
  const [sort, setSort] = useState('newest')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [facets, setFacets] = useState<Facets>({ makes: [], bodies: [], fuels: [], transmissions: [], conditions: [], statuses: [], years: [], colours: [], interiorColours: [] })
  const requestSeq = useRef(0)

  const hasAnyFilter = Boolean(make || bodyType || statusFilter || fuelType || transmission || condition || yearRange || exteriorColour || interiorColour || search)
  const activeFilterCount = [make, bodyType, statusFilter, fuelType, transmission, condition, yearRange, exteriorColour, interiorColour].filter(Boolean).length
  // Sorting price or year has to happen after the fetch, so pull the full set
  // (bounded by MAX_WITH_FILTERS) instead of one page.
  const maxResults = hasAnyFilter || sort !== 'newest' ? MAX_WITH_FILTERS : PAGE_SIZE

  // Facet options come from the cars on the lot, so a chip never leads to zero results.
  useEffect(() => {
    if (!isSupabaseConfigured()) return
    let active = true
    ;(async () => {
      const base = 'make,body_type,fuel_type,transmission,condition,status,year,colour'
      let { data, error } = await supabase
        .from('vehicles')
        .select(`${base},interior_colour,media:vehicle_media(*)`)
        .neq('status', 'sold')
        .neq('status', 'draft')
      if (error) {
        // Migration 011 (interior_colour) not applied yet — degrade gracefully.
        const retry = await supabase
          .from('vehicles')
          .select(base)
          .neq('status', 'sold')
          .neq('status', 'draft')
        data = retry.data as typeof data
        error = retry.error
      }
      if (!active || error || !data) return
      const facetRows = ((data ?? []) as (FacetSource & { media?: VehicleMedia[] })[]).filter(
        (row) => Array.isArray(row.media) && row.media.some((m) => m.is_primary),
      )
      setFacets(buildFacets(facetRows))
    })()
    return () => { active = false }
  }, [])

  // Reset pagination when filters change
  useEffect(() => { setLoadedAll(false) }, [search, make, bodyType, statusFilter, fuelType, transmission, condition, yearRange, exteriorColour, interiorColour, sort])

  // Debounce the search box: one request per pause instead of per keystroke,
  // which also keeps responses from arriving out of order.
  useEffect(() => {
    const value = sanitizeSearch(searchInput)
    if (value === search) return
    const timer = setTimeout(() => setSearch(value), 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const fetchVehicles = (append: boolean) => {
    if (!isSupabaseConfigured()) { setLoading(false); return }
    // Anything that resolves after a newer request started is stale — drop it.
    const seq = ++requestSeq.current
    setFetchError(null)
    setLoading(true)
    ;(async () => {
      try {
        const from = append ? vehicles.length : 0
        const to = from + maxResults - 1
        // Inner-join on media and require a primary Drive-hosted photo. This
        // keeps vehicles without photos out of the query itself, so the total
        // count and pagination match exactly what the buyer sees.
        let q = supabase.from('vehicles')
          .select('*, media:vehicle_media!inner(*)', { count: 'exact' })
          .neq('status', 'sold').neq('status', 'draft')
          .eq('media.is_primary', true)
          .like('media.url', '%googleusercontent.com/d/%')

        const term = sanitizeSearch(search)
        if (term) q = q.or(`make.ilike.%${term}%,model.ilike.%${term}%,trim.ilike.%${term}%,description.ilike.%${term}%`)
        if (make) q = q.eq('make', make)
        if (bodyType) q = q.eq('body_type', bodyType)
        if (statusFilter) q = q.eq('status', statusFilter)
        if (fuelType) q = q.eq('fuel_type', fuelType)
        if (transmission) q = q.eq('transmission', transmission)
        if (condition) q = q.eq('condition', condition)
        // ilike without wildcards is a case-insensitive equality match, so
        // "white" and "White" rows both answer a "White" chip.
        if (exteriorColour) q = q.ilike('colour', exteriorColour)
        if (interiorColour) q = q.ilike('interior_colour', interiorColour)

        // Parse year range
        if (yearRange) {
          const [minYear, maxYear] = yearRange.split('-').map(Number)
          // `0-2014` is a valid range — 0 is falsy, so test for a number, not truthiness.
          if (Number.isFinite(minYear) && Number.isFinite(maxYear)) {
            q = q.gte('year', minYear).lte('year', maxYear)
          }
        }

        const { data, count, error } = await q.order('created_at', { ascending: false }).range(from, to)
        if (!mounted.current || seq !== requestSeq.current) return
        if (error) throw error
        const rows = (data ?? []) as unknown as (Vehicle & { media: VehicleMedia[] })[]
        // The query already guarantees a primary Drive photo. Keep a defensive
        // filter in case a cached response predates the server-side rule.
        const visible = rows.filter((row) => Array.isArray(row.media) && row.media.some((m) => m.is_primary))
        if (append) {
          setVehicles(prev => sortVehicles([...prev, ...visible], sort))
        } else {
          setVehicles(sortVehicles(visible, sort))
        }
        if (count !== null) {
          setTotal(count)
          if (visible.length < maxResults) setLoadedAll(true)
        }
      } catch (err) {
        console.error('[Inventory] Failed to load vehicles:', err)
        if (mounted.current && seq === requestSeq.current) {
          setFetchError('We couldn\'t load vehicles just now. Check your connection and try again.')
        }
      }
      if (mounted.current && seq === requestSeq.current) setLoading(false)
    })()
  }

  useEffect(() => {
    if (!isSupabaseConfigured()) { setLoading(false); return }
    fetchVehicles(false)
  }, [search, make, bodyType, statusFilter, fuelType, transmission, condition, yearRange, exteriorColour, interiorColour, sort])

  const clearAll = () => {
    setSearch(''); setSearchInput('')
    setMake(''); setBodyType(''); setStatusFilter('')
    setFuelType(''); setTransmission(''); setCondition('')
    setYearRange(''); setExteriorColour(''); setInteriorColour('')
    setSearchParams({})
  }
  const hasMore = !loadedAll && vehicles.length < total

  // Active filters as removable chips in the bar, so the state is always visible
  const activeChips = [
    make && { key: 'make', label: make, clear: () => setMake('') },
    bodyType && { key: 'body', label: BODY_LABELS[bodyType] ?? capitalise(bodyType), clear: () => setBodyType('') },
    statusFilter && { key: 'status', label: STATUS_LABELS[statusFilter] ?? capitalise(statusFilter), clear: () => setStatusFilter('') },
    transmission && { key: 'transmission', label: capitalise(transmission), clear: () => setTransmission('') },
    fuelType && { key: 'fuel', label: capitalise(fuelType), clear: () => setFuelType('') },
    condition && { key: 'condition', label: CONDITION_LABELS[condition] ?? capitalise(condition.replace(/-/g, ' ')), clear: () => setCondition('') },
    yearRange && { key: 'year', label: YEAR_RANGES.find(y => y.value === yearRange)?.label ?? yearRange, clear: () => setYearRange('') },
    exteriorColour && { key: 'exterior', label: `Exterior: ${exteriorColour}`, clear: () => setExteriorColour('') },
    interiorColour && { key: 'interior', label: `Interior: ${interiorColour}`, clear: () => setInteriorColour('') },
  ].filter((chip): chip is { key: string; label: string; clear: () => void } => Boolean(chip))

  // Only facets with a real choice behind them. A field where every car shares
  // one value (fuel, transmission, condition today) is not a filter.
  const yearOptions = YEAR_RANGES.filter(range => {
    const [minYear, maxYear] = range.value.split('-').map(Number)
    return facets.years.some(year => year >= minYear && year <= maxYear)
  })
  const facetConfigs = [
    { key: 'make', label: 'Make', value: make, onChange: setMake, options: facets.makes.map(m => ({ value: m, label: m })) },
    { key: 'body', label: 'Body', value: bodyType, onChange: setBodyType, options: facets.bodies.map(b => ({ value: b, label: BODY_LABELS[b] ?? capitalise(b) })) },
    { key: 'status', label: 'Status', value: statusFilter, onChange: setStatusFilter, options: facets.statuses.map(s => ({ value: s, label: STATUS_LABELS[s] ?? capitalise(s) })) },
    { key: 'transmission', label: 'Transmission', value: transmission, onChange: setTransmission, options: facets.transmissions.map(t => ({ value: t, label: capitalise(t) })) },
    { key: 'year', label: 'Year', value: yearRange, onChange: setYearRange, options: yearOptions },
    { key: 'fuel', label: 'Fuel', value: fuelType, onChange: setFuelType, options: facets.fuels.map(f => ({ value: f, label: capitalise(f) })) },
    { key: 'condition', label: 'Condition', value: condition, onChange: setCondition, options: facets.conditions.map(c => ({ value: c, label: CONDITION_LABELS[c] ?? capitalise(c.replace(/-/g, ' ')) })) },
    { key: 'exterior', label: 'Exterior colour', value: exteriorColour, onChange: setExteriorColour, options: facets.colours.map(c => ({ value: c, label: c })) },
    { key: 'interior', label: 'Interior colour', value: interiorColour, onChange: setInteriorColour, options: facets.interiorColours.map(c => ({ value: c, label: c })) },
  ].filter(facet => facet.options.length > 1)

  return (
    <>
      <PageHero
        variant="band"
        size="sm"
        align="center"
        label="Inventory"
        title="Browse our collection"
        subtitle="Real cars. Real prices. Ready to drive."
      />

      <Container className={styles.content}>
        <div className={styles.bar}>
          <div className={styles.barRow}>
            <div className={styles.searchInput}>
              <Input
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="Search make or model"
                aria-label="Search vehicles"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen(open => !open)}
              className={filtersOpen ? styles.filterButtonOpen : styles.filterButton}
              aria-expanded={filtersOpen}
              aria-controls="inventory-filters"
            >
              {filtersOpen ? 'Hide filters' : 'Filters'}
              {activeFilterCount > 0 && <span className={styles.filterCount}>{activeFilterCount}</span>}
            </button>
            <label className={styles.sortWrap}>
              <span className="sr-only">Sort by</span>
              <select
                className={styles.sort}
                value={sort}
                onChange={e => setSort(e.target.value)}
              >
                {SORT_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <p className={styles.resultCount}>
              {loading ? 'Loading' : `${total} ${total === 1 ? 'vehicle' : 'vehicles'}`}
            </p>
          </div>

          {activeChips.length > 0 && (
            <div className={styles.activeRow}>
              {activeChips.map(chip => (
                <button key={chip.key} type="button" onClick={chip.clear} className={styles.activeChip}>
                  {chip.label}
                  <span aria-hidden="true">×</span>
                </button>
              ))}
              <button type="button" onClick={clearAll} className={styles.clearAll}>Clear all</button>
            </div>
          )}
        </div>

        {filtersOpen && (
          <div id="inventory-filters" className={styles.panel}>
            {facetConfigs.map(facet => (
              <Facet
                key={facet.key}
                label={facet.label}
                options={facet.options}
                value={facet.value}
                onChange={facet.onChange}
              />
            ))}
          </div>
        )}

        <p className={styles.gridCount}>
          {loading ? 'Loading' : `${total} ${total === 1 ? 'vehicle' : 'vehicles'}`}
        </p>

        <div className={styles.grid}>
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <VehicleCardSkeleton key={i} />)
          ) : fetchError ? (
            <EmptyState
              className={styles.emptyState}
              title="Couldn't load vehicles"
              message={fetchError}
              action={<Button variant="secondary" size="sm" onClick={() => fetchVehicles(false)}>Try again</Button>}
            />
          ) : vehicles.length === 0 ? (
            <EmptyState
              className={styles.emptyState}
              title="No vehicles found"
              message={hasAnyFilter
                ? 'Try widening the search or clearing a couple of filters. There may be more to see.'
                : "We're restocking the lot. Tell us what you're after and we'll hunt it down."}
              action={hasAnyFilter
                ? <Button variant="secondary" size="sm" onClick={clearAll}>Clear all filters</Button>
                : <Link to="/pre-order"><Button size="sm" variant="secondary">Request a vehicle</Button></Link>}
            />
          ) : (
            vehicles.map(v => <VehicleCard key={v.id} vehicle={v} />)
          )}
        </div>

        {hasMore && !loading && (
          <div className={styles.more}>
            <Button variant="secondary" onClick={() => fetchVehicles(true)} loading={loading}>
              Load more
            </Button>
          </div>
        )}

        <div className={styles.help}>
          <div>
            <p className={styles.helpTitle}>Can&rsquo;t find what you&rsquo;re looking for?</p>
            <p className={styles.helpText}>
              Tell us the spec you want and we&rsquo;ll source it, or message us on WhatsApp for a quick answer.
            </p>
          </div>
          <div className={styles.helpActions}>
            <Link to="/contact"><Button>Send an enquiry</Button></Link>
            <a
              href={config.whatsapp.getDeepLink('Hi Empathon Autos! I need help finding a vehicle.')}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="secondary">WhatsApp us</Button>
            </a>
          </div>
        </div>
      </Container>
    </>
  )
}
