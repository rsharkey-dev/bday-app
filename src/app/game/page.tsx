'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { Ping } from '@/lib/types'
import { MAP_CENTER, TEAM_COLORS } from '@/lib/constants'

const GameMap = dynamic(() => import('@/components/map/GameMap'), { ssr: false })

const TEST_PINGS: Ping[] = [
  { id: '1', team_id: 'team-a', seeker_id: null, lat: MAP_CENTER[0] + 0.002, lng: MAP_CENTER[1] - 0.003, distance: 250, created_at: '' },
  { id: '2', team_id: 'team-a', seeker_id: null, lat: MAP_CENTER[0] - 0.001, lng: MAP_CENTER[1] + 0.002, distance: 180, created_at: '' },
  { id: '3', team_id: 'team-b', seeker_id: null, lat: MAP_CENTER[0] + 0.003, lng: MAP_CENTER[1] + 0.001, distance: 320, created_at: '' },
  { id: '4', team_id: 'team-b', seeker_id: null, lat: MAP_CENTER[0] - 0.002, lng: MAP_CENTER[1] - 0.001, distance: 200, created_at: '' },
]

const UNIQUE_TEAM_IDS = Array.from(new Set(TEST_PINGS.map((p) => p.team_id)))
const teamColorMap: Record<string, string> = Object.fromEntries(
  UNIQUE_TEAM_IDS.map((id, i) => [id, TEAM_COLORS[i % TEAM_COLORS.length]])
)

export default function GamePage() {
  const [boundary, setBoundary] = useState<[number, number][] | null>(null)

  useEffect(() => {
    fetch('/api/game/public')
      .then((r) => r.json())
      .then((data) => {
        if (data.boundary_polygon) setBoundary(data.boundary_polygon)
      })
      .catch(() => {})
  }, [])

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <div className="p-4">
        <h1 className="text-xl font-bold">Game</h1>
      </div>
      <GameMap boundary={boundary} pings={TEST_PINGS} teamColorMap={teamColorMap} />
    </main>
  )
}
