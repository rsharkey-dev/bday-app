'use client'

import { MapContainer, TileLayer, Polygon, CircleMarker, useMapEvents } from 'react-leaflet'
import { MAP_CENTER, MAP_ZOOM } from '@/lib/constants'

function ClickHandler({ onAddPoint }: { onAddPoint: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onAddPoint(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

interface BoundaryEditorProps {
  points: [number, number][]
  onAddPoint: (lat: number, lng: number) => void
  onClear: () => void
  onSave: () => void
}

export default function BoundaryEditor({ points, onAddPoint, onClear, onSave }: BoundaryEditorProps) {
  return (
    <div>
      <div className="h-64 w-full rounded-lg overflow-hidden border border-gray-700">
        <MapContainer
          center={MAP_CENTER}
          zoom={MAP_ZOOM}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ClickHandler onAddPoint={onAddPoint} />
          {points.map((p, i) => (
            <CircleMarker
              key={i}
              center={p}
              radius={5}
              pathOptions={{ color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 1 }}
            />
          ))}
          {points.length >= 3 && (
            <Polygon
              positions={points}
              pathOptions={{
                color: '#f59e0b',
                weight: 2,
                fillColor: '#f59e0b',
                fillOpacity: 0.08,
                dashArray: '8, 4',
              }}
            />
          )}
        </MapContainer>
      </div>
      <div className="flex gap-2 mt-2">
        <span className="text-sm text-gray-400">
          {points.length} point{points.length !== 1 ? 's' : ''} — click map to add
        </span>
        <button
          onClick={onClear}
          className="ml-auto text-sm text-red-400 hover:text-red-300"
        >
          Clear
        </button>
        <button
          onClick={onSave}
          disabled={points.length < 3}
          className="text-sm bg-amber-600 text-white px-3 py-1 rounded disabled:opacity-50"
        >
          Save Boundary
        </button>
      </div>
    </div>
  )
}
