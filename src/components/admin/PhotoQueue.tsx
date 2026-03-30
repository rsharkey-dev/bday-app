'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Photo } from '@/lib/types'

export default function PhotoQueue() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    fetch('/api/photos?status=pending')
      .then((r) => r.json())
      .then((data) => {
        if (mounted) {
          setPhotos(data)
          setLoading(false)
        }
      })
      .catch(() => { if (mounted) setLoading(false) })

    const channel = supabase
      .channel('admin-photos')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'photos' },
        (payload) => {
          const newPhoto = payload.new as Photo
          if (newPhoto.status === 'pending') {
            setPhotos((prev) =>
              prev.some((p) => p.id === newPhoto.id) ? prev : [newPhoto, ...prev]
            )
          }
        }
      )
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(channel)
    }
  }, [])

  async function handleApprove(photoId: string) {
    await fetch(`/api/photos/${photoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved' }),
    })
    setPhotos((prev) => prev.filter((p) => p.id !== photoId))
  }

  async function handleReject(photoId: string) {
    await fetch(`/api/photos/${photoId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'rejected' }),
    })
    setPhotos((prev) => prev.filter((p) => p.id !== photoId))
  }

  return (
    <div className="space-y-3">
      {loading && <p className="text-gray-400 text-sm">Loading...</p>}
      {!loading && photos.length === 0 && <p className="text-gray-500 text-sm">No pending photos</p>}
      {photos.map((photo) => {
        const photoUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${photo.storage_path}`
        return (
          <div key={photo.id} className="flex items-start gap-3 bg-gray-900 rounded-lg p-3">
            <img src={photoUrl} alt="" className="w-20 h-20 object-cover rounded" />
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{photo.seeker_name}</p>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => handleApprove(photo.id)}
                  className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-500"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleReject(photo.id)}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-500"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
