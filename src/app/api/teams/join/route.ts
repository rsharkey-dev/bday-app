import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { joinCode, displayName } = body

  if (!joinCode || typeof joinCode !== 'string' || !displayName || typeof displayName !== 'string') {
    return NextResponse.json({ error: 'joinCode and displayName are required' }, { status: 400 })
  }

  const normalizedCode = joinCode.trim().toUpperCase()
  const trimmedName = displayName.trim()

  if (!normalizedCode || !trimmedName) {
    return NextResponse.json({ error: 'joinCode and displayName are required' }, { status: 400 })
  }

  const { data: team, error: teamError } = await supabaseAdmin
    .from('teams')
    .select('id, name, join_code')
    .eq('join_code', normalizedCode)
    .single()

  if (teamError || !team) {
    return NextResponse.json({ error: 'Invalid team code' }, { status: 404 })
  }

  const { data: seeker, error: seekerError } = await supabaseAdmin
    .from('seekers')
    .insert({ team_id: team.id, display_name: trimmedName })
    .select('id, display_name')
    .single()

  if (seekerError || !seeker) {
    return NextResponse.json({ error: seekerError?.message ?? 'Failed to join team' }, { status: 500 })
  }

  return NextResponse.json({ team, seeker })
}
