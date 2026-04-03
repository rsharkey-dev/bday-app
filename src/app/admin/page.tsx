'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import TeamManager from '@/components/admin/TeamManager'
import PhotoQueue from '@/components/admin/PhotoQueue'
import PowerGranter from '@/components/admin/PowerGranter'
import ResetGame from '@/components/admin/ResetGame'
import ChatFeed from '@/components/seeker/ChatFeed'
import { supabase } from '@/lib/supabase/client'
import { Game, Team, Seeker, Ping, Session } from '@/lib/types'
import { TEAM_COLORS } from '@/lib/constants'
import type { Props as GameMapProps } from '@/components/map/GameMap'
import { useChatRealtime } from '@/hooks/useChatRealtime'
import { usePhotoRealtime } from '@/hooks/usePhotoRealtime'
import { usePickupRealtime } from '@/hooks/usePickupRealtime'
import { useStormRealtime } from '@/hooks/useStormRealtime'

const LocationPicker = dynamic(() => import('@/components/admin/LocationPicker'), { ssr: false })
const BoundaryEditor = dynamic(() => import('@/components/admin/BoundaryEditor'), { ssr: false })
const PickupPlacer = dynamic(() => import('@/components/admin/PickupPlacer'), { ssr: false })
const GameMap = dynamic<GameMapProps>(() => import('@/components/map/GameMap'), { ssr: false })

type TeamWithRelations = Team & { seekers: Seeker[]; pings: Ping[] }

export default function AdminPage() {
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')

  const [game, setGame] = useState<Game | null>(null)
  const [teams, setTeams] = useState<TeamWithRelations[]>([])

  const [boundaryPoints, setBoundaryPoints] = useState<[number, number][]>([])
  const [stormAdvancing, setStormAdvancing] = useState(false)

  const { messages } = useChatRealtime()
  const { photos } = usePhotoRealtime()
  const { pickups } = usePickupRealtime()
  const { circleCenter, circleRadius } = useStormRealtime()

  const teamColorMap = useMemo(() => {
    const m: Record<string, string> = {}
    teams.forEach((t, i) => { m[t.id] = TEAM_COLORS[i % TEAM_COLORS.length] })
    return m
  }, [teams])

  const allPings = useMemo(() => teams.flatMap(t => t.pings), [teams])

  const teamMarkers = useMemo(() =>
    teams
      .filter(t => t.pings.length > 0)
      .map(t => {
        const latest = t.pings.reduce((a, b) => a.created_at > b.created_at ? a : b)
        return { teamId: t.id, teamName: t.name, lat: latest.lat, lng: latest.lng, color: teamColorMap[t.id] ?? '#ffffff' }
      }),
    [teams, teamColorMap]
  )

  const adminSession = useMemo(() => ({
    teamId: '',
    seekerId: null,
    displayName: 'Admin',
    teamName: '',
  }) as unknown as Session, [])

  useEffect(() => {
    if (localStorage.getItem('admin_authed') === 'true') {
      setAuthed(true)
    }
  }, [])

  const fetchData = useCallback(async () => {
    const [gameRes, teamsRes] = await Promise.all([
      fetch('/api/game'),
      fetch('/api/teams'),
    ])
    const gameData = await gameRes.json()
    const teamsData = await teamsRes.json()
    setGame(gameData)
    setTeams(teamsData)
    if (gameData.boundary_polygon?.length) {
      setBoundaryPoints(gameData.boundary_polygon)
    }
  }, [])

  useEffect(() => {
    if (authed) fetchData()
  }, [authed, fetchData])

  useEffect(() => {
    if (!authed) return

    const pingsChannel = supabase
      .channel('admin-pings')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pings' }, () => {
        fetchData()
      })
      .subscribe()

    const teamsChannel = supabase
      .channel('admin-teams')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'teams' }, () => {
        fetchData()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(pingsChannel)
      supabase.removeChannel(teamsChannel)
    }
  }, [authed, fetchData])

  const handleLogin = async () => {
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (res.ok) {
      localStorage.setItem('admin_authed', 'true')
      sessionStorage.setItem('admin_password', password)
      setAuthed(true)
      setAuthError('')
    } else {
      setAuthError('Wrong password')
    }
  }

  const handlePin = async (lat: number, lng: number) => {
    await fetch('/api/game', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned_lat: lat, pinned_lng: lng }),
    })
    setGame(prev => prev ? { ...prev, pinned_lat: lat, pinned_lng: lng } : prev)
  }

  const handleAddBoundaryPoint = (lat: number, lng: number) => {
    setBoundaryPoints(prev => [...prev, [lat, lng]])
  }

  const handleSaveBoundary = async () => {
    await fetch('/api/game', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boundary_polygon: boundaryPoints }),
    })
    setGame(prev => prev ? { ...prev, boundary_polygon: boundaryPoints } : prev)
  }

  const handleCreateTeam = async (name: string) => {
    await fetch('/api/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    await fetchData()
  }

  const handleDeleteTeam = async (teamId: string) => {
    if (!confirm('Delete this team?')) return
    await fetch(`/api/teams/${teamId}`, { method: 'DELETE' })
    await fetchData()
  }

  const handleRechargeTeam = async (teamId: string) => {
    await fetch(`/api/teams/${teamId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ can_ping: true }),
    })
    await fetchData()
  }

  const handleRechargeAll = async () => {
    await fetch('/api/teams/recharge-all', { method: 'POST' })
    await fetchData()
  }

  const handleAdvanceStorm = async () => {
    setStormAdvancing(true)
    try {
      await fetch('/api/admin/storm/advance', { method: 'POST' })
      await fetchData()
    } finally {
      setStormAdvancing(false)
    }
  }

  if (!authed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-950 text-white">
        <div className="w-80">
          <h1 className="text-2xl font-bold mb-4">Admin</h1>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="Password"
            className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 mb-2 text-white"
          />
          {authError && <p className="text-red-400 text-sm mb-2">{authError}</p>}
          <button
            onClick={handleLogin}
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-500"
          >
            Enter
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-950 text-white p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Live Game Map</h2>
        <GameMap
          boundary={game?.boundary_polygon}
          pings={[]}
          teamColorMap={teamColorMap}
          photos={photos}
          pickups={pickups}
          stormCircle={circleCenter && circleRadius != null ? { center: circleCenter, radius: circleRadius } : null}
          teamMarkers={teamMarkers}
          draggable={true}
        />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Your Location</h2>
        <p className="text-sm text-gray-400 mb-2">Click the map to set your hiding spot.</p>
        <LocationPicker
          pinned={game?.pinned_lat && game?.pinned_lng
            ? { lat: game.pinned_lat, lng: game.pinned_lng }
            : null}
          onPin={handlePin}
        />
        {game?.pinned_lat && game?.pinned_lng && (
          <p className="text-sm text-green-400 mt-1">
            Pinned: {game.pinned_lat.toFixed(6)}, {game.pinned_lng.toFixed(6)}
          </p>
        )}
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Play Area Boundary</h2>
        <p className="text-sm text-gray-400 mb-2">Click to add points. Need at least 3 for a polygon.</p>
        <BoundaryEditor
          points={boundaryPoints}
          onAddPoint={handleAddBoundaryPoint}
          onClear={() => setBoundaryPoints([])}
          onSave={handleSaveBoundary}
        />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Grant Power</h2>
        <PowerGranter teams={teams} />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Power Pickups</h2>
        <p className="text-sm text-gray-400 mb-2">Select a power, then click the map to place pickups.</p>
        <PickupPlacer />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Storm Circle</h2>
        <p className="text-sm text-gray-400 mb-2">
          Phase {game?.circle_phase ?? 0} / 8
        </p>
        <button
          onClick={handleAdvanceStorm}
          disabled={stormAdvancing || (game?.circle_phase ?? 0) >= 8}
          className="bg-red-700 hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded"
        >
          {stormAdvancing
            ? 'Advancing...'
            : (game?.circle_phase ?? 0) === 0
            ? 'Start Storm'
            : 'Advance Circle'}
        </button>
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Photo Approvals</h2>
        <p className="text-sm text-gray-400 mb-2">Review and approve photos from seekers.</p>
        <PhotoQueue />
      </section>

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-2">Chat</h2>
        <ChatFeed messages={messages} session={adminSession} />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Teams</h2>
        <TeamManager
          teams={teams}
          onCreateTeam={handleCreateTeam}
          onDeleteTeam={handleDeleteTeam}
          onRechargeTeam={handleRechargeTeam}
          onRechargeAll={handleRechargeAll}
        />
      </section>

      <section className="mt-12 pt-8 border-t border-red-900/30">
        <h2 className="text-lg font-semibold mb-2 text-red-400">Danger Zone</h2>
        <ResetGame onResetComplete={fetchData} />
      </section>
    </main>
  )
}
