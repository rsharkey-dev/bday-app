'use client'

import { MapContainer, TileLayer, Polygon, Circle } from 'react-leaflet'
import { MAP_CENTER } from '@/lib/constants'
import { Ping, Photo } from '@/lib/types'
import PhotoMarker from './PhotoMarker'
import PickupMarker from './PickupMarker'

interface Props {
  boundary?: [number, number][] | null
  pings?: Ping[]
  teamColorMap?: Record<string, string>
  photos?: Photo[]
  pickups?: { id: string; lat: number; lng: number }[]
}

export default function GameMap({ boundary, pings = [], teamColorMap = {}, photos = [], pickups = [] }: Props) {
  return (
    <div className="w-full rounded-lg overflow-hidden border border-gray-700" style={{ height: '60vh' }}>
      <MapContainer
        center={[MAP_CENTER[0] + 0.01, MAP_CENTER[1]]}
        zoom={13}
        dragging={false}
        zoomControl={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        keyboard={false}
        boxZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {boundary && boundary.length >= 3 && (
          <Polygon
            positions={boundary}
            pathOptions={{ color: '#f59e0b', weight: 2, fillColor: '#f59e0b', fillOpacity: 0.08, dashArray: '8, 4' }}
          />
        )}
        {pings.map((ping) => {
          const color = teamColorMap[ping.team_id] ?? '#ffffff'
          return (
            <Circle
              key={ping.id}
              center={[ping.lat, ping.lng]}
              radius={ping.distance}
              pathOptions={{ color, fillColor: color, fillOpacity: 0.08, weight: 2 }}
            />
          )
        })}
        {photos.map((photo) => (
          <PhotoMarker
            key={photo.id}
            photo={photo}
            color={teamColorMap[photo.team_id] ?? '#ffffff'}
            supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL!}
          />
        ))}
        {pickups.map((pickup) => (
          <PickupMarker key={pickup.id} id={pickup.id} lat={pickup.lat} lng={pickup.lng} />
        ))}
      </MapContainer>
    </div>
  )
}
