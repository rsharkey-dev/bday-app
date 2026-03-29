import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function POST() {
  const { error } = await supabaseAdmin
    .from('teams')
    .update({ can_ping: true })
    .eq('game_id', GAME_ID)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
