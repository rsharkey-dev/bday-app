import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('games')
    .select('*')
    .eq('id', GAME_ID)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const update: Record<string, unknown> = {}

  if (body.pinned_lat !== undefined && body.pinned_lng !== undefined) {
    update.pinned_lat = body.pinned_lat
    update.pinned_lng = body.pinned_lng
  }
  if (body.boundary_polygon !== undefined) {
    update.boundary_polygon = body.boundary_polygon
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('games')
    .update(update)
    .eq('id', GAME_ID)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
