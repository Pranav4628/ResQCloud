import React, { useState } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, Popup } from 'react-leaflet'
import L from 'leaflet'

// Fix default marker icons for Vite bundling (Leaflet's default asset
// paths don't resolve correctly under Vite without this).
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

const DEFAULT_CENTER = [18.5204, 73.8567] // Pune, Maharashtra

function LocationMarker({ position, onChange }) {
  useMapEvents({
    click(e) {
      onChange([e.latlng.lat, e.latlng.lng])
    },
  })
  return position ? <Marker position={position} /> : null
}

/** Interactive map for a citizen to pick the emergency's location by
 * clicking on the map (falls back to browser geolocation if available). */
export function LocationPickerMap({ value, onChange, height = '280px' }) {
  const [position, setPosition] = useState(value || null)

  const handleChange = (latlng) => {
    setPosition(latlng)
    onChange(latlng)
  }

  return (
    <div style={{ height }} className="overflow-hidden rounded-xl border border-slate-200">
      <MapContainer center={position || DEFAULT_CENTER} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker position={position} onChange={handleChange} />
      </MapContainer>
    </div>
  )
}

/** Read-only map showing one or more incident markers. */
export function IncidentMapView({ incidents = [], height = '320px', center }) {
  const validIncidents = incidents.filter((i) => i.latitude && i.longitude)
  const mapCenter = center || (validIncidents.length
    ? [validIncidents[0].latitude, validIncidents[0].longitude]
    : DEFAULT_CENTER)

  return (
    <div style={{ height }} className="overflow-hidden rounded-xl border border-slate-200">
      <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {validIncidents.map((incident) => (
          <Marker key={incident.incident_id} position={[incident.latitude, incident.longitude]}>
            <Popup>
              <div className="text-xs">
                <p className="font-semibold">{incident.category}</p>
                <p>{incident.description?.slice(0, 80)}</p>
                <p className="mt-1 text-slate-500">{incident.location_name}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}

export function requestBrowserLocation(options = {}) {
  const {
    timeout = 15000,
    enableHighAccuracy = true,
    maximumAge = 0,
  } = options

  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject({ code: 'NOT_SUPPORTED', message: 'Geolocation is not supported by your browser.' })
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve([pos.coords.latitude, pos.coords.longitude]),
      (err) => {
        const errorMap = {
          1: { code: 'PERMISSION_DENIED', message: 'Location permission was denied. Please enable location access in your browser settings and try again.' },
          2: { code: 'POSITION_UNAVAILABLE', message: 'Your device could not determine its location. Please check your GPS settings.' },
          3: { code: 'TIMEOUT', message: 'Location request timed out. Retrying…' },
        }
        reject(errorMap[err.code] || { code: 'UNKNOWN', message: 'An unknown error occurred while fetching your location.' })
      },
      { timeout, enableHighAccuracy, maximumAge },
    )
  })
}
