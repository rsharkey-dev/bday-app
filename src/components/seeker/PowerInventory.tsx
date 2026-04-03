'use client'

import { useState, useEffect } from 'react'
import { Team, PowerDefinition } from '@/lib/types'
import { supabase } from '@/lib/supabase/client'

interface InventoryItem {
  id: string
  team_id: string
  power_id: string
  used: boolean
  created_at: string
  power_definitions: PowerDefinition
}

interface Props {
  teamId: string
  teams: Team[]
  onUav?: (markers: { teamId: string; teamName: string; lat: number; lng: number }[]) => void
}

export default function PowerInventory({ teamId, teams, onUav }: Props) {
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [selected, setSelected] = useState<InventoryItem | null>(null)
  const [targetTeamId, setTargetTeamId] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('Power used!')
  const [teamsWithPowers, setTeamsWithPowers] = useState<string[]>([])

  useEffect(() => {
    if (!teamId) return
    let mounted = true

    function fetchInventory() {
      fetch(`/api/teams/${teamId}/powers`)
        .then((r) => r.json())
        .then((data) => {
          if (!mounted) return
          const unused = (data.inventory ?? []).filter((item: InventoryItem) => !item.used)
          setInventory(unused)
        })
        .catch(() => {})
    }

    fetchInventory()

    const channel = supabase
      .channel(`powers-${teamId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'team_power_inventory', filter: `team_id=eq.${teamId}` },
        () => fetchInventory()
      )
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(channel)
    }
  }, [teamId])

  function handleSelect(item: InventoryItem) {
    setSelected(item)
    setTargetTeamId('')
    setStatus('idle')
    setErrorMsg('')
    setSuccessMsg('Power used!')
    if (item.power_definitions.effect?.kind === 'sticky_fingers') {
      fetch('/api/teams/with-powers')
        .then((r) => r.json())
        .then((data) => setTeamsWithPowers(data.teamIds ?? []))
        .catch(() => {})
    } else {
      setTeamsWithPowers([])
    }
  }

  function handleBack() {
    setSelected(null)
    setStatus('idle')
    setErrorMsg('')
  }

  async function handleConfirm() {
    if (!selected) return
    const isNegative = selected.power_definitions.type === 'negative'
    if (isNegative && !targetTeamId) return

    setStatus('loading')
    setErrorMsg('')
    try {
      const body: Record<string, string> = { inventoryId: selected.id }
      if (isNegative) body.targetTeamId = targetTeamId

      const res = await fetch('/api/powers/use', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        setErrorMsg(data.error ?? 'Failed to use power')
        setStatus('error')
        return
      }

      const data = await res.json()
      if (data.blocked) {
        setSuccessMsg('Power blocked by Overshield!')
      } else if (data.stolen) {
        setSuccessMsg(`Stole: ${data.stolenPowerName}!`)
      } else if (data.uav) {
        onUav?.(data.teamMarkers)
        setSuccessMsg('UAV deployed!')
      }

      setInventory((prev) => prev.filter((item) => item.id !== selected.id))
      setStatus('success')
      setTimeout(() => {
        setSelected(null)
        setStatus('idle')
      }, 1500)
    } catch {
      setErrorMsg('Something went wrong')
      setStatus('error')
    }
  }

  const otherTeams = teams.filter((t) => t.id !== teamId)
  const isStickyFingers = selected?.power_definitions.effect?.kind === 'sticky_fingers'
  const targetableTeams = isStickyFingers
    ? otherTeams.filter((t) => teamsWithPowers.includes(t.id))
    : otherTeams

  if (selected) {
    const power = selected.power_definitions
    const isNegative = power.type === 'negative'
    const canConfirm = !isNegative || !!targetTeamId

    return (
      <div className="bg-gray-900 rounded-lg p-4 space-y-3">
        <button onClick={handleBack} className="text-gray-400 text-sm hover:text-white">
          ← Back
        </button>
        <div>
          <p className="font-semibold">{power.name}</p>
          <p className="text-sm text-gray-400 mt-1">{power.description}</p>
          <p className="text-xs text-gray-500 mt-1 capitalize">{power.type}</p>
        </div>
        {isNegative && (
          <select
            value={targetTeamId}
            onChange={(e) => setTargetTeamId(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
          >
            <option value="">Select target team...</option>
            {targetableTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
        {isStickyFingers && targetableTeams.length === 0 && (
          <p className="text-yellow-400 text-xs">No teams have powers to steal.</p>
        )}
        {status === 'success' ? (
          <p className="text-green-400 text-sm text-center">{successMsg}</p>
        ) : (
          <button
            onClick={handleConfirm}
            disabled={!canConfirm || status === 'loading'}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white py-2 rounded-lg text-sm font-semibold"
          >
            {status === 'loading' ? 'Using...' : 'Confirm'}
          </button>
        )}
        {status === 'error' && <p className="text-red-400 text-sm">{errorMsg}</p>}
      </div>
    )
  }

  if (inventory.length === 0) {
    return <p className="text-gray-500 text-sm">No powers in inventory.</p>
  }

  return (
    <div className="space-y-2">
      {inventory.map((item) => (
        <button
          key={item.id}
          onClick={() => handleSelect(item)}
          className="w-full text-left bg-gray-900 rounded-lg p-3 hover:bg-gray-800 transition-colors"
        >
          <p className="font-semibold text-sm">{item.power_definitions.name}</p>
          <p className="text-xs text-gray-400 mt-0.5">{item.power_definitions.description}</p>
        </button>
      ))}
    </div>
  )
}
