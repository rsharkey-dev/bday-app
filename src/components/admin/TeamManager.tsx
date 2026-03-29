'use client'

import { useState } from 'react'
import { Team, Seeker, Ping } from '@/lib/types'
import TeamCard from './TeamCard'

type TeamWithRelations = Team & { seekers: Seeker[]; pings: Ping[] }

interface TeamManagerProps {
  teams: TeamWithRelations[]
  onCreateTeam: (name: string) => Promise<void>
  onDeleteTeam: (teamId: string) => Promise<void>
  onRechargeTeam: (teamId: string) => Promise<void>
  onRechargeAll: () => Promise<void>
}

export default function TeamManager({
  teams, onCreateTeam, onDeleteTeam, onRechargeTeam, onRechargeAll
}: TeamManagerProps) {
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)

  const handleCreate = async () => {
    if (!newName.trim()) return
    setCreating(true)
    await onCreateTeam(newName.trim())
    setNewName('')
    setCreating(false)
  }

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          placeholder="Team name"
          className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
        />
        <button
          onClick={handleCreate}
          disabled={creating || !newName.trim()}
          className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50 hover:bg-blue-500"
        >
          {creating ? '...' : 'Create Team'}
        </button>
      </div>

      {teams.length > 0 && (
        <button
          onClick={onRechargeAll}
          className="mb-4 text-sm bg-green-700 text-white px-3 py-1 rounded hover:bg-green-600"
        >
          Recharge All Teams
        </button>
      )}

      <div className="grid gap-3">
        {teams.map((team, i) => (
          <TeamCard
            key={team.id}
            team={team}
            index={i}
            onRecharge={onRechargeTeam}
            onDelete={onDeleteTeam}
          />
        ))}
        {teams.length === 0 && (
          <p className="text-gray-500 text-center py-8">No teams yet. Create one above.</p>
        )}
      </div>
    </div>
  )
}
