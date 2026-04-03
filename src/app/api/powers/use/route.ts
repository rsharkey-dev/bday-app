import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { inventoryId, targetTeamId } = body

  if (!inventoryId) {
    return NextResponse.json({ error: 'inventoryId is required' }, { status: 400 })
  }

  const { data: inventory, error: inventoryError } = await supabaseAdmin
    .from('team_power_inventory')
    .select('*, power_definitions(*)')
    .eq('id', inventoryId)
    .single()

  if (inventoryError || !inventory) {
    return NextResponse.json({ error: 'Inventory item not found' }, { status: 404 })
  }

  if (inventory.used) {
    return NextResponse.json({ error: 'Power already used' }, { status: 409 })
  }

  const power = inventory.power_definitions
  if (!power) {
    return NextResponse.json({ error: 'Power definition not found' }, { status: 500 })
  }

  let resolvedTargetTeamId: string
  if (power.type === 'negative') {
    if (!targetTeamId) {
      return NextResponse.json({ error: 'targetTeamId is required for negative powers' }, { status: 400 })
    }
    if (targetTeamId === inventory.team_id) {
      return NextResponse.json({ error: 'Cannot target your own team with a negative power' }, { status: 400 })
    }
    resolvedTargetTeamId = targetTeamId

    // Check for an active shield on the target
    const { data: shield } = await supabaseAdmin
      .from('team_shields')
      .select('id, power_id, power_definitions(effect)')
      .eq('team_id', resolvedTargetTeamId)
      .eq('consumed', false)
      .order('created_at', { ascending: true })
      .limit(1)
      .single()

    if (shield) {
      // Consume the shield by primary key (optimistic lock via consumed=false)
      const { error: consumeError } = await supabaseAdmin
        .from('team_shields')
        .update({ consumed: true, consumed_by_inventory_id: inventoryId })
        .eq('id', shield.id)
        .eq('consumed', false)

      if (!consumeError) {
        const shieldDef = shield.power_definitions as { effect: { kind: string } } | { effect: { kind: string } }[] | null
        const shieldKind = Array.isArray(shieldDef)
          ? (shieldDef[0]?.effect?.kind ?? 'uno_reverse')
          : (shieldDef?.effect?.kind ?? 'uno_reverse')

        if (shieldKind === 'overshield') {
          // Overshield: nullify the power entirely — no effect on anyone
          await supabaseAdmin.from('team_power_inventory').update({ used: true }).eq('id', inventoryId)
          return NextResponse.json({ blocked: true, message: 'Blocked by Overshield' }, { status: 200 })
        } else {
          // UNO Reverse: redirect power to the attacker
          resolvedTargetTeamId = inventory.team_id
        }
      }
    }
  } else {
    if (targetTeamId) {
      return NextResponse.json({ error: 'targetTeamId must not be provided for positive powers' }, { status: 400 })
    }
    resolvedTargetTeamId = inventory.team_id

    // UNO Reverse / Overshield: create a shield instead of a queue entry
    if (power.effect?.kind === 'uno_reverse' || power.effect?.kind === 'overshield') {
      const { error: markError } = await supabaseAdmin
        .from('team_power_inventory')
        .update({ used: true })
        .eq('id', inventoryId)

      if (markError) return NextResponse.json({ error: markError.message }, { status: 500 })

      const { data: shield, error: shieldError } = await supabaseAdmin
        .from('team_shields')
        .insert({
          team_id: inventory.team_id,
          inventory_id: inventoryId,
          power_id: inventory.power_id,
          consumed: false,
        })
        .select()
        .single()

      if (shieldError) return NextResponse.json({ error: shieldError.message }, { status: 500 })
      return NextResponse.json(shield, { status: 201 })
    }
  }

  if (power.effect?.kind === 'uav') {
    const { error: markError } = await supabaseAdmin
      .from('team_power_inventory')
      .update({ used: true })
      .eq('id', inventoryId)

    if (markError) return NextResponse.json({ error: markError.message }, { status: 500 })

    const { data: pings, error: pingsError } = await supabaseAdmin
      .from('pings')
      .select('team_id, lat, lng, created_at, teams(name)')
      .neq('team_id', inventory.team_id)
      .order('created_at', { ascending: false })

    if (pingsError) return NextResponse.json({ error: pingsError.message }, { status: 500 })

    const latestByTeam = new Map<string, { teamId: string; teamName: string; lat: number; lng: number }>()
    for (const ping of pings ?? []) {
      if (!latestByTeam.has(ping.team_id)) {
        const teamDef = ping.teams as { name: string } | { name: string }[] | null
        const teamName = Array.isArray(teamDef) ? (teamDef[0]?.name ?? 'Unknown') : (teamDef?.name ?? 'Unknown')
        latestByTeam.set(ping.team_id, { teamId: ping.team_id, teamName, lat: ping.lat, lng: ping.lng })
      }
    }

    return NextResponse.json({ uav: true, teamMarkers: Array.from(latestByTeam.values()) }, { status: 200 })
  }

  if (power.effect?.kind === 'sticky_fingers') {
    const { data: targetInventory, error: targetInvError } = await supabaseAdmin
      .from('team_power_inventory')
      .select('id, power_id, power_definitions(name)')
      .eq('team_id', resolvedTargetTeamId)
      .eq('used', false)

    if (targetInvError || !targetInventory || targetInventory.length === 0) {
      return NextResponse.json({ error: 'Target team has no powers to steal' }, { status: 400 })
    }

    const randomIndex = Math.floor(Math.random() * targetInventory.length)
    const stolenItem = targetInventory[randomIndex]

    await supabaseAdmin.from('team_power_inventory').update({ used: true }).eq('id', stolenItem.id)
    await supabaseAdmin.from('team_power_inventory').update({ used: true }).eq('id', inventoryId)

    const { data: newItem, error: newItemError } = await supabaseAdmin
      .from('team_power_inventory')
      .insert({ team_id: inventory.team_id, power_id: stolenItem.power_id, used: false })
      .select('*, power_definitions(*)')
      .single()

    if (newItemError) return NextResponse.json({ error: newItemError.message }, { status: 500 })

    const powerDef = stolenItem.power_definitions as { name: string } | { name: string }[] | null
    const stolenName = Array.isArray(powerDef) ? (powerDef[0]?.name ?? 'Unknown') : (powerDef?.name ?? 'Unknown')

    return NextResponse.json({ stolen: true, stolenPowerName: stolenName, newInventoryItem: newItem }, { status: 200 })
  }

  const { data: maxRow } = await supabaseAdmin
    .from('team_ping_queue')
    .select('position')
    .eq('team_id', resolvedTargetTeamId)
    .order('position', { ascending: false })
    .limit(1)
    .single()

  const nextPosition = (maxRow?.position ?? 0) + 1

  const { error: markError } = await supabaseAdmin
    .from('team_power_inventory')
    .update({ used: true })
    .eq('id', inventoryId)

  if (markError) return NextResponse.json({ error: markError.message }, { status: 500 })

  const { data: queueItem, error: queueError } = await supabaseAdmin
    .from('team_ping_queue')
    .insert({
      team_id: resolvedTargetTeamId,
      power_id: inventory.power_id,
      granted_by_team_id: inventory.team_id,
      inventory_id: inventoryId,
      position: nextPosition,
    })
    .select()
    .single()

  if (queueError) return NextResponse.json({ error: queueError.message }, { status: 500 })
  return NextResponse.json(queueItem, { status: 201 })
}
