import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID, PICKUP_RADIUS_METERS } from '@/lib/constants'
import { haversine, cardinalDirection } from '@/lib/haversine'
import type { PowerEffect } from '@/lib/types'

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

  // 3.5 — check for queued power
  const { data: queueItem } = await supabaseAdmin
    .from('team_ping_queue')
    .select('*, power_definitions(*)')
    .eq('team_id', teamId)
    .eq('consumed', false)
    .order('position', { ascending: true })
    .limit(1)
    .single()

  const distance = Math.round(haversine(lat, lng, game.pinned_lat, game.pinned_lng))

  // 4.5 — apply power effect
  let responseDistance = distance
  let direction: string | undefined
  let activePowerId: string | null = null
  let activePowerEffect: PowerEffect | null = null

  if (queueItem) {
    const effect = queueItem.power_definitions?.effect as PowerEffect | undefined
    if (effect) {
      activePowerId = queueItem.power_id
      activePowerEffect = effect

      if (effect.kind === 'fake_distance') {
        responseDistance = effect.value
      } else if (effect.kind === 'add_direction') {
        direction = cardinalDirection(lat, lng, game.pinned_lat, game.pinned_lng)
      }
    }
  }

  const { data: ping, error: pingError } = await supabaseAdmin
    .from('pings')
    .insert({
      team_id: teamId,
      seeker_id: seekerId,
      lat,
      lng,
      distance,
      power_id: activePowerId,
      power_effect: activePowerEffect,
    })
    .select()
    .single()

  if (pingError || !ping) return NextResponse.json({ error: 'Failed to save ping' }, { status: 500 })

  // mark queue item consumed
  if (queueItem) {
    await supabaseAdmin
      .from('team_ping_queue')
      .update({ consumed: true, consumed_at: new Date().toISOString(), ping_id: ping.id })
      .eq('id', queueItem.id)
  }

  await supabaseAdmin.from('teams').update({ can_ping: false }).eq('id', teamId)

  // Check for nearby unclaimed pickups
  let claimedPickup: { powerName: string; pickupId: string } | undefined

  const { data: pickups } = await supabaseAdmin
    .from('power_pickups')
    .select('id, lat, lng, power_id, power_definitions(name)')
    .eq('game_id', GAME_ID)
    .is('claimed_by_team_id', null)

  if (pickups && pickups.length > 0) {
    let closest: (typeof pickups)[0] | null = null
    let closestDist = Infinity

    for (const pickup of pickups) {
      const d = haversine(lat, lng, pickup.lat, pickup.lng)
      if (d < closestDist) {
        closestDist = d
        closest = pickup
      }
    }

    if (closest && closestDist <= PICKUP_RADIUS_METERS) {
      const now = new Date().toISOString()
      const { data: claimed } = await supabaseAdmin
        .from('power_pickups')
        .update({ claimed_by_team_id: teamId, claimed_at: now })
        .eq('id', closest.id)
        .is('claimed_by_team_id', null)
        .select()
        .single()

      if (claimed) {
        await supabaseAdmin
          .from('team_power_inventory')
          .insert({ team_id: teamId, power_id: closest.power_id, used: false })

        const powerDef = closest.power_definitions as { name: string } | { name: string }[] | null
        const powerName = Array.isArray(powerDef) ? (powerDef[0]?.name ?? 'Unknown Power') : (powerDef?.name ?? 'Unknown Power')
        claimedPickup = {
          powerName,
          pickupId: closest.id,
        }
      }
    }
  }

  const response: Record<string, unknown> = { distance: responseDistance, ping }
  if (direction !== undefined) response.direction = direction
  if (claimedPickup !== undefined) response.claimedPickup = claimedPickup

  return NextResponse.json(response)
}
