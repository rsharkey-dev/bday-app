'use client'

import { CircleMarker, Popup } from 'react-leaflet'
import { Photo } from '@/lib/types'

interface Props {
  photo: Photo
  color: string
  supabaseUrl: string
}

export default function PhotoMarker({ photo, color, supabaseUrl }: Props) {
  const photoUrl = `${supabaseUrl}/storage/v1/object/public/photos/${photo.storage_path}`

  return (
    <CircleMarker
      center={[photo.lat, photo.lng]}
      radius={6}
      pathOptions={{ color, fillColor: color, fillOpacity: 0.8, weight: 2 }}
    >
      <Popup>
        <div style={{ textAlign: 'center' }}>
          <img src={photoUrl} alt="" style={{ width: 120, borderRadius: 4 }} />
          <p style={{ margin: '4px 0 0', fontSize: 12 }}>{photo.seeker_name}</p>
        </div>
      </Popup>
    </CircleMarker>
  )
}
