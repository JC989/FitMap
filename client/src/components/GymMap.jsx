
import { useEffect } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet'
import { Link } from 'react-router-dom'
import L from 'leaflet'

import 'leaflet/dist/leaflet.css'
import './GymMap.css'

const defaultCenter = [40.7128, -74.006]

function createGymIcon(active = false) {
  return L.divIcon({
    className: 'fitmap-marker',
    html: `
      <div class="gym-map-pin ${active ? 'active' : ''}">
        <svg viewBox="0 0 24 24" width="18" height="18"
          fill="none" stroke="currentColor" stroke-width="2">
          <path d="m6.5 6.5 11 11"/>
          <path d="m21 21-1-1"/>
          <path d="m3 3 1 1"/>
          <path d="m18 22 4-4"/>
          <path d="m2 6 4-4"/>
          <path d="m3 10 7-7"/>
          <path d="m14 21 7-7"/>
        </svg>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 38],
    popupAnchor: [0, -40],
  })
}

const defaultIcon = createGymIcon()
const activeIcon = createGymIcon(true)

// Custom marker for the user's current location
const userLocationIcon = L.divIcon({
  className: 'fitmap-user-marker',
  html: '<div class="user-location-dot"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  popupAnchor: [0, -12],
})

function getCoordinates(gym) {
  if (
    gym.latitude == null ||
    gym.longitude == null ||
    gym.latitude === '' ||
    gym.longitude === ''
  ) {
    return null
  }

  const lat = Number(gym.latitude)
  const lng = Number(gym.longitude)

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return null
  }

  return [lat, lng]
}

// Validate the user's location before displaying it
function getUserCoordinates(userLocation) {
  if (!userLocation) return null

  return getCoordinates({
    latitude: userLocation.lat,
    longitude: userLocation.lng,
  })
}

function MapFocus({ gyms, selectedGym, userLocation }) {
  const map = useMap()

  useEffect(() => {
    if (selectedGym) {
      const coordinates = getCoordinates(selectedGym)

      if (coordinates) {
        map.flyTo(coordinates, 15)
        return
      }
    }

    const userCoordinates = getUserCoordinates(userLocation)

    if (userCoordinates) {
      map.flyTo(userCoordinates, 13)
      return
    }

    const coordinates = gyms
      .map(getCoordinates)
      .filter(Boolean)

    if (coordinates.length > 0) {
      map.fitBounds(coordinates, {
        padding: [45, 45],
        maxZoom: 14,
      })
    }
  }, [map, gyms, selectedGym, userLocation])

  return null
}

// Explain the meaning of each map marker
function MapLegend() {
  return (
    <div
      className="gym-map-legend"
      role="group"
      aria-label="Map legend"
    >
      <h4>Map legend</h4>

      <div className="map-legend-item">
        <span
          className="map-legend-pin"
          aria-hidden="true"
        />
        <span>Outdoor gym</span>
      </div>

      <div className="map-legend-item">
        <span
          className="map-legend-pin active"
          aria-hidden="true"
        />
        <span>Selected / AI-recommended gym</span>
      </div>

      <div className="map-legend-item">
        <span
          className="map-legend-location"
          aria-hidden="true"
        />
        <span>Your current location</span>
      </div>
    </div>
  )
}

function GymMap({
  gyms = [],
  selectedGym = null,
  onSelectGym,
  highlightedGymIds = [],
  userLocation = null,
}) {
  const userCoordinates = getUserCoordinates(userLocation)

  return (
    <div className="gym-map-wrapper">
      <MapContainer
        center={defaultCenter}
        zoom={11}
        scrollWheelZoom
        className="gym-map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapFocus
          gyms={gyms}
          selectedGym={selectedGym}
          userLocation={userLocation}
        />

        {gyms.map((gym) => {
          const coordinates = getCoordinates(gym)

          if (!coordinates) return null

          const isActive =
            String(selectedGym?.gym_id) === String(gym.gym_id) ||
            highlightedGymIds.some(
              (id) => String(id) === String(gym.gym_id)
            )

          return (
            <Marker
              key={gym.gym_id}
              position={coordinates}
              icon={isActive ? activeIcon : defaultIcon}
              eventHandlers={{
                click: () => onSelectGym?.(gym),
              }}
            >
              <Popup>
                <div className="gym-map-popup">
                  <strong>{gym.name}</strong>

                  {gym.street_address && (
                    <p>{gym.street_address}</p>
                  )}

                  <p>
                    {[gym.city, gym.state]
                      .filter(Boolean)
                      .join(', ')}
                  </p>

                  {gym.avg_rating != null && (
                    <p>
                      Rating: {gym.avg_rating} / 5
                    </p>
                  )}

                  <p>Free Access</p>

                  {gym.wheelchair_accessible && (
                    <p>Wheelchair Accessible</p>
                  )}

                  <Link
                    to={`/gyms/${gym.gym_id}`}
                    className="map-details-link"
                  >
                    View gym details
                  </Link>
                </div>
              </Popup>
            </Marker>
          )
        })}

        {/* Display the user's current location */}
        {userCoordinates && (
          <Marker
            position={userCoordinates}
            icon={userLocationIcon}
          >
            <Popup>Your current location</Popup>
          </Marker>
        )}
      </MapContainer>

      {/* Display the map legend */}
      <MapLegend />
    </div>
  )
}

export default GymMap
