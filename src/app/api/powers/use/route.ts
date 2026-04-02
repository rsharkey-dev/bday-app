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
      .select('id')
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
        // Redirect: power applies to the attacker instead
        resolvedTargetTeamId = inventory.team_id
      }
    }
  } else {
    if (targetTeamId) {
      return NextResponse.json({ error: 'targetTeamId must not be provided for positive powers' }, { status: 400 })
    }
    resolvedTargetTeamId = inventory.team_id

    // UNO Reverse: create a shield instead of a queue entry
    if (power.effect?.kind === 'uno_reverse') {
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
