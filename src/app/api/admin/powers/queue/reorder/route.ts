import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const { items } = body as { items: Array<{ id: string; position: number }> }

  if (!items || !Array.isArray(items)) {
    return NextResponse.json({ error: 'items array is required' }, { status: 400 })
  }

  const updates = await Promise.all(
    items.map(({ id, position }) =>
      supabaseAdmin
        .from('team_ping_queue')
        .update({ position })
        .eq('id', id)
    )
  )

  const failed = updates.find(r => r.error)
  if (failed?.error) return NextResponse.json({ error: failed.error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
