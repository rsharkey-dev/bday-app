import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function GET() {
  const { data: teams, error } = await supabaseAdmin
    .from('teams')
    .select('*, seekers(*), pings(distance, created_at)')
    .eq('game_id', GAME_ID)
    .order('created_at', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(teams)
}

export async function POST(req: NextRequest) {
  const { name } = await req.json()

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json({ error: 'Team name is required' }, { status: 400 })
  }

  const joinCode = generateJoinCode()

  const { data, error } = await supabaseAdmin
    .from('teams')
    .insert({ game_id: GAME_ID, name: name.trim(), join_code: joinCode })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}

function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}
