'use client'

import { useState, useEffect } from 'react'
import { PowerDefinition, Team } from '@/lib/types'

interface Props {
  teams: Team[]
}

export default function PowerGranter({ teams }: Props) {
  const [powers, setPowers] = useState<PowerDefinition[]>([])
  const [selectedPowerSlug, setSelectedPowerSlug] = useState('')
  const [selectedTeamId, setSelectedTeamId] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    fetch('/api/powers')
      .then((r) => r.json())
      .then((data) => {
        setPowers(data)
        if (data.length > 0) setSelectedPowerSlug(data[0].slug)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (teams.length > 0 && !selectedTeamId) setSelectedTeamId(teams[0].id)
  }, [teams, selectedTeamId])

  async function handleGrant() {
    if (!selectedPowerSlug || !selectedTeamId) return
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/admin/powers/grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId: selectedTeamId, powerSlug: selectedPowerSlug }),
      })
      if (!res.ok) {
        const data = await res.json()
        setErrorMsg(data.error ?? 'Failed to grant power')
        setStatus('error')
        return
      }
      setStatus('success')
      setTimeout(() => setStatus('idle'), 2000)
    } catch {
      setErrorMsg('Something went wrong')
      setStatus('error')
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <select
          value={selectedPowerSlug}
          onChange={(e) => setSelectedPowerSlug(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
        >
          {powers.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name} ({p.type})
            </option>
          ))}
        </select>
        <select
          value={selectedTeamId}
          onChange={(e) => setSelectedTeamId(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
        >
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <button
        onClick={handleGrant}
        disabled={status === 'loading' || powers.length === 0 || teams.length === 0}
        className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white py-2 rounded text-sm font-semibold"
      >
        {status === 'loading' ? 'Granting...' : status === 'success' ? 'Granted!' : 'Grant Power'}
      </button>
      {status === 'error' && <p className="text-red-400 text-sm">{errorMsg}</p>}
    </div>
  )
}
