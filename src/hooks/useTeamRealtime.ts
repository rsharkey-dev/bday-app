'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Ping, Team } from '@/lib/types'
import { GAME_ID } from '@/lib/constants'

export function useTeamRealtime({ teamId }: { teamId: string }) {
  const [pings, setPings] = useState<Ping[]>([])
  const [canPing, setCanPing] = useState(false)
  const [loading, setLoading] = useState(true)

  function addPing(ping: Ping) {
    setPings((prev) => (prev.some((p) => p.id === ping.id) ? prev : [...prev, ping]))
  }

  useEffect(() => {
    if (!teamId) return
    let mounted = true

    async function init() {
      // Fetch initial can_ping for this team
      const { data: teamData } = await supabase
        .from('teams')
        .select('can_ping')
        .eq('id', teamId)
        .single()

      if (mounted && teamData) setCanPing(teamData.can_ping)

      // Fetch all team IDs for this game, then load all pings
      const { data: teams } = await supabase
        .from('teams')
        .select('id')
        .eq('game_id', GAME_ID)

      if (mounted && teams) {
        const teamIds = teams.map((t) => t.id)
        const { data: allPings } = await supabase
          .from('pings')
          .select('*')
          .in('team_id', teamIds)

        if (mounted && allPings) setPings(allPings)
      }

      if (mounted) setLoading(false)
    }

    init()

    const pingsChannel = supabase
      .channel('pings')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'pings' },
        (payload) => {
          const newPing = payload.new as Ping
          setPings((prev) => (prev.some((p) => p.id === newPing.id) ? prev : [...prev, newPing]))
        }
      )
      .subscribe()

    const teamChannel = supabase
      .channel('team-updates')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'teams' },
        (payload) => {
          const updated = payload.new as Team
          if (updated.id === teamId) setCanPing(updated.can_ping)
        }
      )
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(pingsChannel)
      supabase.removeChannel(teamChannel)
    }
  }, [teamId])

  return { pings, canPing, loading, addPing }
}
