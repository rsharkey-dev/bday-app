'use client'

import { useState } from 'react'
import { getCurrentPosition } from '@/lib/geo'
import { Ping } from '@/lib/types'

interface Props {
  teamId: string
  seekerId: string
  canPing: boolean
  onPingResult: (ping: Ping) => void
}

export default function PingButton({ teamId, seekerId, canPing, onPingResult }: Props) {
  const [pinging, setPinging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handlePing() {
    setPinging(true)
    setError(null)
    try {
      const { lat, lng } = await getCurrentPosition()
      const res = await fetch('/api/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId, seekerId, lat, lng }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'Ping failed')
        return
      }
      const data = await res.json()
      onPingResult(data.ping)
    } catch (err) {
      if (err instanceof GeolocationPositionError) {
        if (err.code === 1) setError('Location access denied')
        else if (err.code === 2) setError('Location unavailable')
        else setError('Location timed out')
      } else {
        setError('Something went wrong')
      }
    } finally {
      setPinging(false)
    }
  }

  return (
    <div className="w-full">
      <button
        onClick={handlePing}
        disabled={!canPing || pinging}
        className={`w-full py-4 rounded-xl text-lg font-bold transition-colors ${
          pinging
            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
            : canPing
            ? 'bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white'
            : 'bg-gray-700 text-gray-500 cursor-not-allowed'
        }`}
      >
        {pinging ? 'Pinging...' : canPing ? 'Ping' : 'Ping Used — Wait for Recharge'}
      </button>
      {error && <p className="mt-2 text-center text-red-400 text-sm">{error}</p>}
    </div>
  )
}
