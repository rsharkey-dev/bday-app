'use client'

import { Circle } from 'react-leaflet'
import { Ping } from '@/lib/types'

interface Props {
  ping: Ping
  color: string
}

export default function PingCircle({ ping, color }: Props) {
  return (
    <Circle
      center={[ping.lat, ping.lng]}
      radius={ping.distance}
      pathOptions={{ color, fillColor: color, fillOpacity: 0.08, weight: 2 }}
    />
  )
}
