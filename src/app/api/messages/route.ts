import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('messages')
    .select('*')
    .eq('game_id', GAME_ID)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json((data ?? []).reverse())
}

export async function POST(req: NextRequest) {
  const { displayName, body, seekerId } = await req.json()

  if (!displayName || !body) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  if (body.length > 500) {
    return NextResponse.json({ error: 'Message too long' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('messages')
    .insert({
      game_id: GAME_ID,
      seeker_id: seekerId ?? null,
      display_name: displayName,
      body,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
