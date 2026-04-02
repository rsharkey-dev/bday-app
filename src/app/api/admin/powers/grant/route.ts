import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { teamId, powerSlug } = body

  if (!teamId || !powerSlug) {
    return NextResponse.json({ error: 'teamId and powerSlug are required' }, { status: 400 })
  }

  const { data: power, error: powerError } = await supabaseAdmin
    .from('power_definitions')
    .select('id')
    .eq('slug', powerSlug)
    .single()

  if (powerError || !power) {
    return NextResponse.json({ error: 'Power not found' }, { status: 404 })
  }

  const { data, error } = await supabaseAdmin
    .from('team_power_inventory')
    .insert({ team_id: teamId, power_id: power.id, used: false })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
