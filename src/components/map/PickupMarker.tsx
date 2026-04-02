'use client'

import { CircleMarker } from 'react-leaflet'

interface Props {
  id: string
  lat: number
  lng: number
}

export default function PickupMarker({ lat, lng }: Props) {
  return (
    <CircleMarker
      center={[lat, lng]}
      radius={8}
      pathOptions={{
        color: '#f59e0b',
        fillColor: '#f59e0b',
        fillOpacity: 0.6,
        weight: 2,
      }}
    />
  )
}
