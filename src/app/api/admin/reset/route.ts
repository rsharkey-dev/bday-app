import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/server'
import { GAME_ID } from '@/lib/constants'

export async function POST(req: Request) {
  try {
    const { clearTeams = false, clearBoundary = false } = await req.json()

    // 1. Fetch team IDs for this game
    const { data: teams, error: teamsErr } = await supabaseAdmin
      .from('teams')
      .select('id')
      .eq('game_id', GAME_ID)
    if (teamsErr) throw teamsErr
    const teamIds = (teams ?? []).map((t) => t.id)

    // 2. Delete photo storage files
    if (teamIds.length > 0) {
      const { data: photos, error: photosQueryErr } = await supabaseAdmin
        .from('photos')
        .select('storage_path')
        .in('team_id', teamIds)
      if (photosQueryErr) throw photosQueryErr
      const paths = (photos ?? []).map((p) => p.storage_path).filter(Boolean)
      if (paths.length > 0) {
        const { error: storageErr } = await supabaseAdmin.storage.from('photos').remove(paths)
        if (storageErr) throw storageErr
      }
    }

    // 3–8. Delete related records
    if (teamIds.length > 0) {
      const deletes = [
        supabaseAdmin.from('team_shields').delete().in('team_id', teamIds),
        supabaseAdmin.from('team_ping_queue').delete().in('team_id', teamIds),
        supabaseAdmin.from('team_power_inventory').delete().in('team_id', teamIds),
        supabaseAdmin.from('pings').delete().in('team_id', teamIds),
        supabaseAdmin.from('photos').delete().in('team_id', teamIds),
      ]
      for (const op of deletes) {
        const { error } = await op
        if (error) throw error
      }
    }

    // 8. Delete messages and pickups for this game
    const { error: msgsErr } = await supabaseAdmin
      .from('messages')
      .delete()
      .eq('game_id', GAME_ID)
    if (msgsErr) throw msgsErr

    const { error: pickupsErr } = await supabaseAdmin
      .from('power_pickups')
      .delete()
      .eq('game_id', GAME_ID)
    if (pickupsErr) throw pickupsErr

    // 9. Recharge all teams
    if (teamIds.length > 0) {
      const { error: rechargeErr } = await supabaseAdmin
        .from('teams')
        .update({ can_ping: true })
        .in('id', teamIds)
      if (rechargeErr) throw rechargeErr
    }

    // 10. Optionally clear teams (cascades seekers)
    if (clearTeams) {
      const { error: teamsDelErr } = await supabaseAdmin
        .from('teams')
        .delete()
        .eq('game_id', GAME_ID)
      if (teamsDelErr) throw teamsDelErr
    }

    // 11. Reset storm state
    const { error: stormErr } = await supabaseAdmin
      .from('games')
      .update({ circle_phase: 0, circle_center_lat: null, circle_center_lng: null, circle_radius: null })
      .eq('id', GAME_ID)
    if (stormErr) throw stormErr

    // 12. Optionally clear boundary
    if (clearBoundary) {
      const { error: boundaryErr } = await supabaseAdmin
        .from('games')
        .update({ boundary_polygon: [] })
        .eq('id', GAME_ID)
      if (boundaryErr) throw boundaryErr
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Reset error:', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
