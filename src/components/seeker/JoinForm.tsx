'use client'

import { useState, FormEvent } from 'react'
import { Session } from '@/lib/types'

interface Props {
  onJoin: (session: Session) => void
}

export default function JoinForm({ onJoin }: Props) {
  const [joinCode, setJoinCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/teams/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ joinCode, displayName }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong')
        return
      }

      onJoin({
        teamId: data.team.id,
        seekerId: data.seeker.id,
        displayName: data.seeker.display_name,
        teamName: data.team.name,
      })
    } catch {
      setError('Network error — try again')
    } finally {
      setLoading(false)
    }
  }

  const disabled = loading || !joinCode.trim() || !displayName.trim()

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 w-full max-w-sm">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700" htmlFor="joinCode">
          Team Code
        </label>
        <input
          id="joinCode"
          type="text"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          maxLength={6}
          autoCapitalize="characters"
          inputMode="text"
          autoComplete="off"
          placeholder="ABCD12"
          className="uppercase tracking-widest text-center text-2xl font-mono border-2 border-gray-300 rounded-xl px-4 py-4 focus:border-blue-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700" htmlFor="displayName">
          Your Name
        </label>
        <input
          id="displayName"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={20}
          autoComplete="off"
          placeholder="e.g. Alex"
          className="text-xl border-2 border-gray-300 rounded-xl px-4 py-4 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {error && (
        <p className="text-red-600 text-sm text-center">{error}</p>
      )}

      <button
        type="submit"
        disabled={disabled}
        className="mt-2 bg-blue-600 text-white text-lg font-semibold rounded-xl py-4 disabled:opacity-40 active:bg-blue-700"
      >
        {loading ? 'Joining…' : 'Join Team'}
      </button>
    </form>
  )
}
