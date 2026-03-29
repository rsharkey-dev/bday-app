'use client'

import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import { MAP_CENTER, MAP_ZOOM } from '@/lib/constants'
import L from 'leaflet'

const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

function ClickHandler({ onClickPosition }: { onClickPosition: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onClickPosition(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

interface LocationPickerProps {
  pinned: { lat: number; lng: number } | null
  onPin: (lat: number, lng: number) => void
}

export default function LocationPicker({ pinned, onPin }: LocationPickerProps) {
  return (
    <div className="h-64 w-full rounded-lg overflow-hidden border border-gray-700">
      <MapContainer
        center={pinned ? [pinned.lat, pinned.lng] : MAP_CENTER}
        zoom={MAP_ZOOM}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ClickHandler onClickPosition={onPin} />
        {pinned && <Marker position={[pinned.lat, pinned.lng]} icon={markerIcon} />}
      </MapContainer>
    </div>
  )
}
