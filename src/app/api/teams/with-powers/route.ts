import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('team_power_inventory')
    .select('team_id')
    .eq('used', false)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const teamIds = [...new Set((data ?? []).map((r) => r.team_id))]
  return NextResponse.json({ teamIds })
}
