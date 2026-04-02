'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'

export function useScrambledEffect({ teamId }: { teamId: string }) {
  const [isScrambled, setIsScrambled] = useState(false)

  async function checkScrambled() {
    const { data } = await supabase
      .from('team_ping_queue')
      .select('*, power_definitions(effect)')
      .eq('team_id', teamId)
      .eq('consumed', false)

    const scrambled = (data ?? []).some(
      (entry) => (entry.power_definitions as { effect?: { kind?: string } } | null)?.effect?.kind === 'scrambled'
    )
    setIsScrambled(scrambled)
  }

  useEffect(() => {
    if (!teamId) return

    checkScrambled()

    const channel = supabase
      .channel(`scrambled-${teamId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'team_ping_queue', filter: `team_id=eq.${teamId}` },
        () => checkScrambled()
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'team_ping_queue', filter: `team_id=eq.${teamId}` },
        () => checkScrambled()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId])

  return { isScrambled }
}
