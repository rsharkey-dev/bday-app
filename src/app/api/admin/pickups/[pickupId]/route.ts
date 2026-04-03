import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ pickupId: string }> }) {
  const { pickupId } = await params

  const { error } = await supabaseAdmin
    .from('power_pickups')
    .delete()
    .eq('id', pickupId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
