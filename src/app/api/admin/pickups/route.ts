import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('power_pickups')
    .select('*, power_definitions(id, slug, name)')
    .eq('game_id', GAME_ID)
    .order('created_at', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { lat, lng, powerSlug } = body

  if (!powerSlug || typeof lat !== 'number' || typeof lng !== 'number') {
    return NextResponse.json({ error: 'lat, lng, and powerSlug are required' }, { status: 400 })
  }

  const { data: power, error: powerError } = await supabaseAdmin
    .from('power_definitions')
    .select('id')
    .eq('slug', powerSlug)
    .single()

  if (powerError || !power) return NextResponse.json({ error: 'Power not found' }, { status: 404 })

  const { data, error } = await supabaseAdmin
    .from('power_pickups')
    .insert({ game_id: GAME_ID, power_id: power.id, lat, lng })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
