'use client'

import { MapContainer, TileLayer, Polygon, Circle, CircleMarker, Tooltip } from 'react-leaflet'
import { MAP_CENTER } from '@/lib/constants'
import { Ping, Photo } from '@/lib/types'
import PhotoMarker from './PhotoMarker'
import PickupMarker from './PickupMarker'

function approximateCircle(center: [number, number], radiusMeters: number, points = 64): [number, number][] {
  const R = 6371000
  const dLat = (radiusMeters / R) * (180 / Math.PI)
  const dLng = dLat / Math.cos((center[0] * Math.PI) / 180)
  return Array.from({ length: points }, (_, i) => {
    const angle = (i * 2 * Math.PI) / points
    return [center[0] + dLat * Math.cos(angle), center[1] + dLng * Math.sin(angle)] as [number, number]
  })
}

const WORLD_OUTER: [number, number][] = [[90, -180], [90, 180], [-90, 180], [-90, -180]]

interface TeamMarker {
  teamId: string
  teamName: string
  lat: number
  lng: number
  color: string
}

export interface Props {
  boundary?: [number, number][] | null
  pings?: Ping[]
  teamColorMap?: Record<string, string>
  photos?: Photo[]
  pickups?: { id: string; lat: number; lng: number }[]
  stormCircle?: { center: [number, number]; radius: number } | null
  teamMarkers?: TeamMarker[]
  draggable?: boolean
}

export default function GameMap({ boundary, pings = [], teamColorMap = {}, photos = [], pickups = [], stormCircle, teamMarkers = [], draggable = false }: Props) {
  return (
    <div className="w-full rounded-lg overflow-hidden border border-gray-700" style={{ height: '60vh' }}>
      <MapContainer
        center={[MAP_CENTER[0] + 0.01, MAP_CENTER[1]]}
        zoom={13}
        minZoom={13}
        maxZoom={18}
        dragging={draggable}
        zoomControl={true}
        scrollWheelZoom={true}
        doubleClickZoom={true}
        touchZoom={true}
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
        {stormCircle && (
          <>
            <Polygon
              positions={[WORLD_OUTER, approximateCircle(stormCircle.center, stormCircle.radius)]}
              pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.3, weight: 0 }}
            />
            <Circle
              center={stormCircle.center}
              radius={stormCircle.radius}
              pathOptions={{ color: '#ef4444', fill: false, weight: 2, dashArray: '6, 4' }}
            />
          </>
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
        {teamMarkers.map((tm) => (
          <CircleMarker
            key={tm.teamId}
            center={[tm.lat, tm.lng]}
            radius={10}
            pathOptions={{ color: tm.color, fillColor: tm.color, fillOpacity: 0.85, weight: 2 }}
          >
            <Tooltip permanent direction="top" offset={[0, -12]}>{tm.teamName}</Tooltip>
          </CircleMarker>
        ))}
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
