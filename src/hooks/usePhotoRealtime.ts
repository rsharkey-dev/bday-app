'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Photo } from '@/lib/types'

export function usePhotoRealtime() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function init() {
      const res = await fetch('/api/photos?status=approved')
      const data = await res.json()
      if (mounted) {
        setPhotos(data)
        setLoading(false)
      }
    }

    init()

    const channel = supabase
      .channel('photos-approved')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'photos' },
        (payload) => {
          const updated = payload.new as Photo
          if (updated.status === 'approved') {
            setPhotos((prev) =>
              prev.some((p) => p.id === updated.id) ? prev : [updated, ...prev]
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

  return { photos, loading }
}
