'use client'

import { useState, useEffect } from 'react'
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
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null)

  useEffect(() => {
    if (selectedPhoto) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [selectedPhoto])

  return (
    <>
      <div className="space-y-3 max-h-[70vh] overflow-y-auto">
        {photos.length === 0 && (
          <p className="text-gray-500 text-sm text-center">No photos yet</p>
        )}
        {photos.map((photo) => {
          const color = teamColorMap[photo.team_id] ?? '#ffffff'
          return (
            <div
              key={photo.id}
              className="bg-gray-900 rounded-lg overflow-hidden"
              style={{ borderTop: `3px solid ${color}` }}
            >
              <img
                src={getPhotoUrl(photo.storage_path)}
                alt=""
                className="w-full max-h-48 object-cover cursor-pointer"
                loading="lazy"
                onClick={() => setSelectedPhoto(photo)}
              />
              <div className="px-3 py-2">
                <p className="text-sm font-medium text-white">{photo.seeker_name}</p>
                <p className="text-xs text-gray-400">{timeAgo(photo.created_at)}</p>
              </div>
            </div>
          )
        })}
      </div>

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
          onClick={() => setSelectedPhoto(null)}
          onTouchMove={(e) => e.preventDefault()}
          style={{ touchAction: 'none' }}
        >
          <button
            className="absolute top-4 right-4 text-white text-2xl leading-none p-2"
            onClick={() => setSelectedPhoto(null)}
            aria-label="Close"
          >
            &times;
          </button>
          <img
            src={getPhotoUrl(selectedPhoto.storage_path)}
            alt=""
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  )
}
