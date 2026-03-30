'use client'

import { Photo } from '@/lib/types'

interface Props {
  photos: Photo[]
  teamColorMap: Record<string, string>
}

function getPhotoUrl(storagePath: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${storagePath}`
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  return `${Math.floor(diff / 3600)}h ago`
}

export default function PhotoTimeline({ photos, teamColorMap }: Props) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">Photos</h3>
      {photos.length === 0 && (
        <p className="text-gray-500 text-sm text-center">No photos yet</p>
      )}
      <div className="space-y-2 max-h-[40vh] overflow-y-auto">
        {photos.map((photo) => {
          const color = teamColorMap[photo.team_id] ?? '#ffffff'
          return (
            <div
              key={photo.id}
              className="flex items-start gap-3 bg-gray-900 rounded-lg p-2"
              style={{ borderLeft: `4px solid ${color}` }}
            >
              <img
                src={getPhotoUrl(photo.storage_path)}
                alt=""
                className="w-16 h-16 object-cover rounded"
                loading="lazy"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{photo.seeker_name}</p>
                <p className="text-xs text-gray-400">{timeAgo(photo.created_at)}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
