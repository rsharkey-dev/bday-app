import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'
import {
  STORM_PHASE_MULTIPLIERS,
  STORM_FINAL_RADIUS,
  STORM_MAX_PHASE,
  boundingRadius,
  randomCenterAroundAdmin,
} from '@/lib/storm'

export async function POST() {
  const { data: game, error: gameErr } = await supabaseAdmin
    .from('games')
    .select('circle_phase, pinned_lat, pinned_lng, boundary_polygon')
    .eq('id', GAME_ID)
    .single()

  if (gameErr || !game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })

  if (game.pinned_lat == null || game.pinned_lng == null) {
    return NextResponse.json({ error: 'Admin location not set' }, { status: 400 })
  }

  if (game.circle_phase >= STORM_MAX_PHASE) {
    return NextResponse.json({ error: 'Storm already at final phase' }, { status: 400 })
  }

  const newPhase = game.circle_phase + 1
  const boundary: [number, number][] = game.boundary_polygon ?? []
  const { centerLat: baseLat, centerLng: baseLng, radius: baseRadius } = boundingRadius(boundary)

  let centerLat: number
  let centerLng: number
  let radius: number

  if (newPhase === 1) {
    centerLat = baseLat
    centerLng = baseLng
    radius = baseRadius
  } else if (newPhase === STORM_MAX_PHASE) {
    centerLat = game.pinned_lat
    centerLng = game.pinned_lng
    radius = STORM_FINAL_RADIUS
  } else {
    radius = baseRadius * STORM_PHASE_MULTIPLIERS[newPhase]
    const center = randomCenterAroundAdmin(game.pinned_lat, game.pinned_lng, radius)
    centerLat = center.centerLat
    centerLng = center.centerLng
  }

  const { data, error } = await supabaseAdmin
    .from('games')
    .update({
      circle_phase: newPhase,
      circle_center_lat: centerLat,
      circle_center_lng: centerLng,
      circle_radius: radius,
    })
    .eq('id', GAME_ID)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
