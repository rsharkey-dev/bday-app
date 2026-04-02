'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'

interface PickupStub {
  id: string
  lat: number
  lng: number
  created_at: string
}

export function usePickupRealtime() {
  const [pickups, setPickups] = useState<PickupStub[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function init() {
      const res = await fetch('/api/pickups')
      if (mounted && res.ok) {
        const data: PickupStub[] = await res.json()
        setPickups(data)
      }
      if (mounted) setLoading(false)
    }

    init()

    const channel = supabase
      .channel('pickup-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'power_pickups' },
        (payload) => {
          const row = payload.new as PickupStub & { claimed_by_team_id: string | null }
          if (!row.claimed_by_team_id) {
            setPickups((prev) =>
              prev.some((p) => p.id === row.id) ? prev : [...prev, { id: row.id, lat: row.lat, lng: row.lng, created_at: row.created_at }]
            )
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'power_pickups' },
        (payload) => {
          const row = payload.new as { id: string; claimed_by_team_id: string | null }
          if (row.claimed_by_team_id) {
            setPickups((prev) => prev.filter((p) => p.id !== row.id))
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'power_pickups' },
        (payload) => {
          const row = payload.old as { id: string }
          setPickups((prev) => prev.filter((p) => p.id !== row.id))
        }
      )
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(channel)
    }
  }, [])

  return { pickups, loading }
}
