import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'
import { haversine } from '@/lib/haversine'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { teamId, seekerId, lat, lng } = body

  if (
    !teamId || !seekerId ||
    typeof lat !== 'number' || typeof lng !== 'number' ||
    lat < -90 || lat > 90 || lng < -180 || lng > 180
  ) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const { data: team, error: teamError } = await supabaseAdmin
    .from('teams')
    .select('can_ping')
    .eq('id', teamId)
    .single()

  if (teamError || !team) return NextResponse.json({ error: 'Team not found' }, { status: 404 })
  if (!team.can_ping) return NextResponse.json({ error: 'Ping not available' }, { status: 403 })

  const { data: game, error: gameError } = await supabaseAdmin
    .from('games')
    .select('pinned_lat, pinned_lng')
    .eq('id', GAME_ID)
    .single()

  if (gameError || !game) return NextResponse.json({ error: 'Game not found' }, { status: 500 })
  if (game.pinned_lat === null || game.pinned_lng === null) {
    return NextResponse.json({ error: 'Ryan not pinned yet' }, { status: 500 })
  }

  const distance = Math.round(haversine(lat, lng, game.pinned_lat, game.pinned_lng))

  const { data: ping, error: pingError } = await supabaseAdmin
    .from('pings')
    .insert({ team_id: teamId, seeker_id: seekerId, lat, lng, distance })
    .select()
    .single()

  if (pingError || !ping) return NextResponse.json({ error: 'Failed to save ping' }, { status: 500 })

  await supabaseAdmin.from('teams').update({ can_ping: false }).eq('id', teamId)

  return NextResponse.json({ distance, ping })
}
