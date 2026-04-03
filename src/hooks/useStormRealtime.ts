'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'

interface StormState {
  circlePhase: number
  circleCenter: [number, number] | null
  circleRadius: number | null
  justAdvanced: boolean
}

export function useStormRealtime() {
  const [state, setState] = useState<StormState>({
    circlePhase: 0,
    circleCenter: null,
    circleRadius: null,
    justAdvanced: false,
  })
  const initialized = useRef(false)

  useEffect(() => {
    let mounted = true

    async function fetchStorm() {
      try {
        const r = await fetch('/api/game/public')
        if (!r.ok || !mounted) return
        const data = await r.json()

        const newPhase: number = data.circle_phase ?? 0
        const newCenter: [number, number] | null =
          data.circle_center_lat != null && data.circle_center_lng != null
            ? [data.circle_center_lat, data.circle_center_lng]
            : null
        const newRadius: number | null = data.circle_radius ?? null

        if (!initialized.current) {
          initialized.current = true
          setState({ circlePhase: newPhase, circleCenter: newCenter, circleRadius: newRadius, justAdvanced: false })
          return
        }

        setState((prev) => ({
          circlePhase: newPhase,
          circleCenter: newCenter,
          circleRadius: newRadius,
          justAdvanced: newPhase > prev.circlePhase ? true : prev.justAdvanced,
        }))
      } catch {
        // ignore fetch errors
      }
    }

    fetchStorm()
    const intervalId = setInterval(fetchStorm, 5000)

    // Keep realtime as bonus (works only if games table is in Supabase realtime publication)
    const channel = supabase
      .channel('storm-realtime')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'games' },
        (payload) => {
          const row = payload.new as {
            circle_phase: number
            circle_center_lat: number | null
            circle_center_lng: number | null
            circle_radius: number | null
          }
          setState((prev) => ({
            circlePhase: row.circle_phase,
            circleCenter:
              row.circle_center_lat != null && row.circle_center_lng != null
                ? [row.circle_center_lat, row.circle_center_lng]
                : null,
            circleRadius: row.circle_radius,
            justAdvanced: row.circle_phase > prev.circlePhase ? true : prev.justAdvanced,
          }))
        },
      )
      .subscribe()

    return () => {
      mounted = false
      clearInterval(intervalId)
      supabase.removeChannel(channel)
    }
  }, [])

  const dismissAdvance = useCallback(() => {
    setState((prev) => ({ ...prev, justAdvanced: false }))
  }, [])

  return { ...state, dismissAdvance }
}
