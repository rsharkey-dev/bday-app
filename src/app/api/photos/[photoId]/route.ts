import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ photoId: string }> }
) {
  const { photoId } = await params
  const body = await req.json()
  const { status } = body

  if (status !== 'approved' && status !== 'rejected') {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  if (status === 'rejected') {
    const { data: photo } = await supabaseAdmin
      .from('photos')
      .select('storage_path')
      .eq('id', photoId)
      .single()

    if (photo?.storage_path) {
      await supabaseAdmin.storage.from('photos').remove([photo.storage_path])
    }
  }

  const { data, error } = await supabaseAdmin
    .from('photos')
    .update({ status })
    .eq('id', photoId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
