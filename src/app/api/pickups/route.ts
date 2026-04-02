import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('power_pickups')
    .select('id, lat, lng, created_at')
    .eq('game_id', GAME_ID)
    .is('claimed_by_team_id', null)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
