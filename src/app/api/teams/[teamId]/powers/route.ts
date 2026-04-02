import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ teamId: string }> }
) {
  const { teamId } = await params

  const [inventoryResult, queueResult, shieldsResult] = await Promise.all([
    supabaseAdmin
      .from('team_power_inventory')
      .select('*, power_definitions(*)')
      .eq('team_id', teamId)
      .order('created_at', { ascending: true }),
    supabaseAdmin
      .from('team_ping_queue')
      .select('*, power_definitions(*)')
      .eq('team_id', teamId)
      .eq('consumed', false)
      .order('position', { ascending: true }),
    supabaseAdmin
      .from('team_shields')
      .select('*, power_definitions(*)')
      .eq('team_id', teamId)
      .eq('consumed', false),
  ])

  if (inventoryResult.error) {
    return NextResponse.json({ error: inventoryResult.error.message }, { status: 500 })
  }
  if (queueResult.error) {
    return NextResponse.json({ error: queueResult.error.message }, { status: 500 })
  }
  if (shieldsResult.error) {
    return NextResponse.json({ error: shieldsResult.error.message }, { status: 500 })
  }

  return NextResponse.json({ inventory: inventoryResult.data, queue: queueResult.data, shields: shieldsResult.data })
}
