'use client'

import { Team, Seeker, Ping } from '@/lib/types'
import { TEAM_COLORS } from '@/lib/constants'
import TeamPowerPanel from './TeamPowerPanel'

interface TeamCardProps {
  team: Team & { seekers: Seeker[]; pings: Ping[] }
  index: number
  onRecharge: (teamId: string) => void
  onDelete: (teamId: string) => void
}

export default function TeamCard({ team, index, onRecharge, onDelete }: TeamCardProps) {
  const color = TEAM_COLORS[index % TEAM_COLORS.length]
  const latestPing = team.pings?.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0]

  return (
    <div className="border border-gray-700 rounded-lg p-4 bg-gray-900">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
          <h3 className="font-semibold text-lg">{team.name}</h3>
        </div>
        <code className="bg-gray-800 px-2 py-1 rounded text-sm font-mono">{team.join_code}</code>
      </div>

      <div className="mt-2 text-sm text-gray-400">
        {team.seekers?.length || 0} member{team.seekers?.length !== 1 ? 's' : ''}
        {team.seekers?.length > 0 && (
          <span>: {team.seekers.map(s => s.display_name).join(', ')}</span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-2 text-sm">
        <span className={team.can_ping ? 'text-green-400' : 'text-red-400'}>
          {team.can_ping ? 'Ping ready' : 'Ping spent'}
        </span>
        {latestPing && (
          <span className="text-gray-500">
            — last: {Math.round(latestPing.distance)}m
          </span>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <button
          onClick={() => onRecharge(team.id)}
          disabled={team.can_ping}
          className="text-sm bg-green-700 text-white px-3 py-1 rounded disabled:opacity-30 hover:bg-green-600"
        >
          Recharge
        </button>
        <button
          onClick={() => onDelete(team.id)}
          className="text-sm bg-red-900 text-red-300 px-3 py-1 rounded hover:bg-red-800"
        >
          Delete
        </button>
      </div>

      <TeamPowerPanel teamId={team.id} />
    </div>
  )
}
