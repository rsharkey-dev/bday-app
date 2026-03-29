'use client'

import { Polygon } from 'react-leaflet'

interface Props {
  positions: [number, number][]
}

export default function BoundaryPolygon({ positions }: Props) {
  if (positions.length < 3) return null

  return (
    <Polygon
      positions={positions}
      pathOptions={{ color: '#f59e0b', weight: 2, fillColor: '#f59e0b', fillOpacity: 0.08, dashArray: '8, 4' }}
    />
  )
}
