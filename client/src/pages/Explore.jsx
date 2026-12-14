import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  LocateFixed,
  Accessibility,
  SlidersHorizontal,
  RefreshCw,
  MapPin,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react'

import GymMap from '../components/GymMap'
import GymCard from '../components/GymCard'
import Chatbot from '../components/Chatbot'

import { gymService } from '../services/gymService'
import { equipmentService } from '../services/equipmentService'

import './Explore.css'

function Explore() {
  const [gyms, setGyms] = useState([])
  const [equipmentTypes, setEquipmentTypes] = useState([])

  const [search, setSearch] = useState('')
  const [equipment, setEquipment] = useState([])
  const [equipmentOpen, setEquipmentOpen] = useState(false)
  const [accessibleOnly, setAccessibleOnly] = useState(false)

  const [equipmentMatches, setEquipmentMatches] = useState(null)
  const [nearbyGyms, setNearbyGyms] = useState(null)

  const [selectedGym, setSelectedGym] = useState(null)
const [userLocation, setUserLocation] = useState(null)

const [highlightedGymIds, setHighlightedGymIds] = useState([])

  const [loading, setLoading] = useState(true)
  const [filtering, setFiltering] = useState(false)
  const [locating, setLocating] = useState(false)

  const [error, setError] = useState('')
  const [filterError, setFilterError] = useState('')
  const [locationError, setLocationError] = useState('')

  const [reloadKey, setReloadKey] = useState(0)

  // Load actual gym records and equipment types.
  useEffect(() => {
    let cancelled = false

    async function loadGyms() {
      try {
        setLoading(true)
        setError('')

        const [allGyms, mapGyms, types] = await Promise.all([
          gymService.getAll(),
          gymService.getMapGyms(),
          equipmentService.getTypes(),
        ])

        if (cancelled) return

        const gymLookup = new Map(
          allGyms.map((gym) => [
            String(gym.gym_id),
            gym,
          ])
        )

        const combinedGyms = mapGyms.map((gym) => ({
          ...gymLookup.get(String(gym.gym_id)),
          ...gym,
        }))

        setGyms(combinedGyms)
        setEquipmentTypes(types)
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || 'Unable to load outdoor gyms.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadGyms()

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // Retrieve matching gyms from the equipment endpoint.
  useEffect(() => {
    let cancelled = false

    async function filterEquipment() {
      if (equipment.length === 0) {
        setEquipmentMatches(null)
        setFiltering(false)
        setFilterError('')
        return
      }

      try {
        setFiltering(true)
        setFilterError('')

        const results = await Promise.all(
          equipment.map((type) => gymService.filterEquipment(type, accessibleOnly))
        )
        const matchingIds = results.map((items) =>
          new Set(items.map((gym) => String(gym.gym_id)))
        )
        const ids = [...matchingIds[0]].filter((id) =>
          matchingIds.every((matches) => matches.has(id))
        )

        if (!cancelled) {
          setEquipmentMatches({
            equipment,
            accessibleOnly,
            ids,
          })
        }
      } catch (err) {
        if (!cancelled) {
          setEquipmentMatches(null)
          setFilterError(
            err.message || 'Unable to filter equipment.'
          )
        }
      } finally {
        if (!cancelled) {
          setFiltering(false)
        }
      }
    }

    filterEquipment()

    return () => {
      cancelled = true
    }
  }, [equipment, accessibleOnly])

  // Combine search, accessibility, equipment and distance filters.
  const filteredGyms = useMemo(() => {
    const query = search.trim().toLowerCase()

    const nearbyLookup = nearbyGyms
      ? new Map(
          nearbyGyms.map((gym) => [
            String(gym.gym_id),
            gym.distance_km,
          ])
        )
      : null

    const matchingEquipment =
      equipmentMatches?.equipment === equipment &&
      equipmentMatches?.accessibleOnly === accessibleOnly
        ? new Set(equipmentMatches.ids)
        : null

    let results = gyms
      .filter((gym) => {
        const id = String(gym.gym_id)

        const searchableText = [
          gym.name,
          gym.city,
          gym.state,
          gym.street_address,
          gym.zip_code,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        const matchesSearch =
          !query || searchableText.includes(query)

        const matchesAccessibility =
          !accessibleOnly || gym.wheelchair_accessible

        const matchesEquipment =
          equipment.length === 0 || matchingEquipment?.has(id)

        const matchesLocation =
          !nearbyLookup || nearbyLookup.has(id)

        return (
          matchesSearch &&
          matchesAccessibility &&
          matchesEquipment &&
          matchesLocation
        )
      })
      .map((gym) => ({
        ...gym,
        ...(nearbyLookup
          ? {
              distance_km: nearbyLookup.get(
                String(gym.gym_id)
              ),
            }
          : {}),
      }))

    if (nearbyLookup) {
      results = results.sort(
        (a, b) => a.distance_km - b.distance_km
      )
    }

    return results
  }, [
    gyms,
    search,
    equipment,
    accessibleOnly,
    equipmentMatches,
    nearbyGyms,
  ])

  const activeGym = filteredGyms.find(
    (gym) =>
      String(gym.gym_id) === String(selectedGym?.gym_id)
  ) || null

  function toggleEquipment(name) {
    setEquipment((previous) => previous.includes(name)
      ? previous.filter((item) => item !== name)
      : [...previous, name])
    setSelectedGym(null)
  }

  function resetFilters() {
    setSearch('')
    setEquipment([])
    setEquipmentOpen(false)
    setAccessibleOnly(false)
    setEquipmentMatches(null)
    setNearbyGyms(null)
    setUserLocation(null)
    setSelectedGym(null)
    setFilterError('')
    setLocationError('')
    setHighlightedGymIds([])
  }

  function findNearbyGyms() {
    setLocationError('')

    if (!navigator.geolocation) {
      setLocationError(
        'Location services are unavailable in your browser.'
      )
      return
    }

    setLocating(true)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }

        try {
          const results = await gymService.getNearby(
            location.lat,
            location.lng,
            5
          )

          setUserLocation(location)
          setNearbyGyms(results)
          setSelectedGym(null)
        } catch (err) {
          setLocationError(
            err.message || 'Unable to find nearby gyms.'
          )
        } finally {
          setLocating(false)
        }
      },
      () => {
        setLocationError(
          'Unable to access your location. Check your browser permissions.'
        )
        setLocating(false)
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      }
    )
  }

  return (
    <main className="explore-page">

      {/* Page heading */}
      <section className="explore-heading">
        <span className="section-eyebrow">
          DISCOVER YOUR CITY
        </span>

        <h1>Find your next workout.</h1>

        <p>
          Explore free outdoor gyms and find equipment
          that fits your routine.
        </p>
      </section>

      {/* Search and filters */}
      <section className="explore-controls">

        <div className="explore-search-row">
          <div className="explore-search">
            <Search size={21} />

            <input
              type="search"
              placeholder="Search by gym, city or address"
              aria-label="Search outdoor gyms"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setSelectedGym(null)
              }}
            />
          </div>

          <button
            className={`nearby-button ${
              nearbyGyms !== null ? 'active' : ''
            }`}
            onClick={findNearbyGyms}
            disabled={locating || loading}
          >
            {locating ? (
              <LoaderCircle
                size={19}
                className="explore-spinner"
              />
            ) : (
              <LocateFixed size={19} />
            )}

            {locating ? 'Locating...' : 'Near me'}
          </button>
        </div>

        <div className="explore-filter-row">
          <div className="equipment-filter" onKeyDown={(event) => {
            if (event.key === 'Escape') setEquipmentOpen(false)
          }}>
            <button type="button" className="equipment-filter-trigger"
              aria-expanded={equipmentOpen} aria-controls="equipment-options"
              disabled={loading} onClick={() => setEquipmentOpen((open) => !open)}>
              <SlidersHorizontal size={17} />
              <span>{equipment.length ? `Equipment (${equipment.length})` : 'All equipment'}</span>
              <span aria-hidden="true">{equipmentOpen ? '▴' : '▾'}</span>
            </button>
            {equipmentOpen && (
              <div id="equipment-options" className="equipment-dropdown">
                <div className="equipment-dropdown-header">
                  <strong>Equipment</strong>
                  <button type="button" className="equipment-clear-button" onClick={() => {
                    setEquipment([])
                    setSelectedGym(null)
                  }}>Clear</button>
                </div>
                <p className="equipment-dropdown-hint">Select all equipment you need.</p>
                <div className="equipment-options">
                  {equipmentTypes.map((type) => (
                    <label key={type.equipment_type_id} className="equipment-option">
                      <input type="checkbox" checked={equipment.includes(type.name)}
                        onChange={() => toggleEquipment(type.name)} />
                      <span>{type.name}</span>
                    </label>
                  ))}
                </div>
                <button type="button" className="equipment-done-button"
                  onClick={() => setEquipmentOpen(false)}>Done</button>
              </div>
            )}
          </div>

          <button
            className={`accessibility-filter ${
              accessibleOnly ? 'active' : ''
            }`}
            aria-pressed={accessibleOnly}
            onClick={() => {
              setAccessibleOnly(!accessibleOnly)
              setSelectedGym(null)
            }}
          >
            <Accessibility size={19} />
            Wheelchair accessible
          </button>

          <button
            className="reset-filters-button"
            onClick={resetFilters}
            disabled={locating}
          >
            <RefreshCw size={15} />
            Reset filters
          </button>
        </div>

        {nearbyGyms !== null && (
          <p className="nearby-message">
            <MapPin size={15} />
            Showing gyms within 5 km of your location.
          </p>
        )}

        {(filterError || locationError) && (
          <div className="explore-error" role="alert">
            <AlertCircle size={19} />
            {filterError || locationError}
          </div>
        )}
      </section>

      {/* Gym listings and map */}
      <section className="explore-layout">

        <div className="explore-results">
          <div className="results-heading">
            <h2>Outdoor gyms</h2>

            <span aria-live="polite">
              {loading || filtering
                ? 'Loading...'
                : filterError || error
                  ? 'Results unavailable'
                  : `${filteredGyms.length} ${
                      filteredGyms.length === 1
                        ? 'gym'
                        : 'gyms'
                    } found`}
            </span>
          </div>

          {loading ? (
            <div className="explore-status">
              <LoaderCircle
                size={30}
                className="explore-spinner"
              />
              <p>Loading outdoor gyms...</p>
            </div>
          ) : error ? (
            <div className="explore-status">
              <AlertCircle size={30} />

              <h3>Unable to load gyms</h3>

              <p>{error}</p>

              <button
                className="primary-button"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </button>
            </div>
          ) : filtering ? (
            <div className="explore-status">
              <LoaderCircle
                size={30}
                className="explore-spinner"
              />
              <p>Finding matching gyms...</p>
            </div>
          ) : filterError ? (
            <div className="explore-status">
              <AlertCircle size={30} />
              <h3>Equipment filter unavailable</h3>
              <button
                className="primary-button"
                onClick={resetFilters}
              >
                Reset filters
              </button>
            </div>
          ) : filteredGyms.length === 0 ? (
            <div className="explore-status">
              <Search size={32} />

              <h3>No matching gyms</h3>

              <p>Try changing your search or filters.</p>

              <button
                className="primary-button"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="gym-results-list">
              {filteredGyms.map((gym) => (
                <GymCard
                  key={gym.gym_id}
                  gym={gym}
                  selected={
                    String(activeGym?.gym_id) ===
                    String(gym.gym_id)
                  }
                  onSelect={setSelectedGym}
                />
              ))}
            </div>
          )}
        </div>

        <div className="explore-map-panel">
          <GymMap
  gyms={filteredGyms}
  selectedGym={activeGym}
  onSelectGym={setSelectedGym}
  userLocation={userLocation}
  highlightedGymIds={highlightedGymIds}
/>
        </div>

      </section>

      <Chatbot
        userLocation={userLocation}
        onRecommendGyms={setHighlightedGymIds}
      />

    </main>
  )
}

export default Explore
