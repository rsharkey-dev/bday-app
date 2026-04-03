import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('games')
    .select('id, boundary_polygon, circle_phase, circle_center_lat, circle_center_lng, circle_radius, created_at')
    .eq('id', GAME_ID)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
