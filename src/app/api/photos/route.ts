import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') ?? 'approved'

  const { data, error } = await supabaseAdmin
    .from('photos')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const teamId = formData.get('teamId') as string | null
  const seekerId = formData.get('seekerId') as string | null
  const seekerName = formData.get('seekerName') as string | null
  const latStr = formData.get('lat') as string | null
  const lngStr = formData.get('lng') as string | null

  if (!file || !teamId || !seekerName || !latStr || !lngStr) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const lat = parseFloat(latStr)
  const lng = parseFloat(lngStr)
  if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 })
  }

  const storagePath = `${teamId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.webp`

  const { error: uploadError } = await supabaseAdmin.storage
    .from('photos')
    .upload(storagePath, file, { contentType: file.type, upsert: false })

  if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 })

  const { data, error } = await supabaseAdmin
    .from('photos')
    .insert({
      team_id: teamId,
      seeker_id: seekerId,
      seeker_name: seekerName,
      lat,
      lng,
      storage_path: storagePath,
      status: 'pending',
    })
    .select()
    .single()

  if (error) {
    await supabaseAdmin.storage.from('photos').remove([storagePath])
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
