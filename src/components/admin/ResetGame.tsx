'use client'

import { useState } from 'react'

type Status = 'idle' | 'confirming' | 'loading' | 'success' | 'error'

interface Props {
  onResetComplete: () => Promise<void>
}

export default function ResetGame({ onResetComplete }: Props) {
  const [clearTeams, setClearTeams] = useState(false)
  const [clearBoundary, setClearBoundary] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleConfirm() {
    setStatus('loading')
    setErrorMsg('')
    try {
      const res = await fetch('/api/admin/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearTeams, clearBoundary }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Reset failed')
      }
      await onResetComplete()
      setStatus('success')
      setClearTeams(false)
      setClearBoundary(false)
      setTimeout(() => setStatus('idle'), 2000)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err))
      setStatus('error')
    }
  }

  return (
    <div className="bg-gray-900 border border-red-900/40 rounded-lg p-4 max-w-lg">
      <p className="text-sm text-gray-300 mb-4">
        Clears all <span className="text-white">messages, photos, pings, power inventory, ping
        queue, and shields</span>. Teams are recharged. Game data is preserved unless options below
        are checked.
      </p>

      <label className="flex items-center gap-2 text-sm text-gray-300 mb-2 cursor-pointer">
        <input
          type="checkbox"
          checked={clearTeams}
          onChange={(e) => setClearTeams(e.target.checked)}
          disabled={status === 'loading'}
          className="accent-red-500"
        />
        Also clear all teams &amp; players
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-300 mb-4 cursor-pointer">
        <input
          type="checkbox"
          checked={clearBoundary}
          onChange={(e) => setClearBoundary(e.target.checked)}
          disabled={status === 'loading'}
          className="accent-red-500"
        />
        Also clear play boundary
      </label>

      {status === 'idle' || status === 'error' ? (
        <button
          onClick={() => setStatus('confirming')}
          className="px-4 py-2 bg-red-700 hover:bg-red-600 text-white text-sm rounded font-medium"
        >
          Reset Game
        </button>
      ) : status === 'confirming' ? (
        <div className="flex items-center gap-3">
          <span className="text-amber-400 text-sm font-medium">Are you sure? This cannot be undone.</span>
          <button
            onClick={() => setStatus('idle')}
            className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="px-3 py-1.5 bg-red-700 hover:bg-red-600 text-white text-sm rounded font-medium"
          >
            Yes, Reset
          </button>
        </div>
      ) : status === 'loading' ? (
        <button disabled className="px-4 py-2 bg-red-900 text-gray-400 text-sm rounded font-medium cursor-not-allowed">
          Resetting...
        </button>
      ) : (
        <span className="text-green-400 text-sm font-medium">Reset complete.</span>
      )}

      {status === 'error' && errorMsg && (
        <p className="mt-2 text-red-400 text-xs">{errorMsg}</p>
      )}
    </div>
  )
}
