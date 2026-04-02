'use client'

import { useState } from 'react'
import { getCurrentPosition } from '@/lib/geo'
import { Ping } from '@/lib/types'

interface ClaimedPickup {
  powerName: string
  pickupId: string
}

interface Props {
  teamId: string
  seekerId: string
  canPing: boolean
  displayName: string
  onPingResult: (ping: Ping, direction?: string, claimedPickup?: ClaimedPickup) => void
}

export default function PingButton({ teamId, seekerId, canPing, displayName, onPingResult }: Props) {
  const [pinging, setPinging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCoordForm, setShowCoordForm] = useState(false)
  const [manualLat, setManualLat] = useState('')
  const [manualLng, setManualLng] = useState('')

  async function sendPing(lat: number, lng: number) {
    setPinging(true)
    setError(null)
    try {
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
      const ping = { ...data.ping, distance: data.distance }
      onPingResult(ping, data.direction, data.claimedPickup)
    } catch {
      setError('Something went wrong')
    } finally {
      setPinging(false)
    }
  }

  async function handlePing() {
    if (displayName === 'test-user') {
      setShowCoordForm(true)
      return
    }
    setPinging(true)
    setError(null)
    try {
      const { lat, lng } = await getCurrentPosition()
      await sendPing(lat, lng)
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

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    const lat = parseFloat(manualLat)
    const lng = parseFloat(manualLng)
    if (isNaN(lat) || isNaN(lng)) {
      setError('Enter valid lat/lng values')
      return
    }
    setShowCoordForm(false)
    await sendPing(lat, lng)
  }

  return (
    <div className="w-full">
      <button
        onClick={handlePing}
        disabled={!canPing || pinging || showCoordForm}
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
      {showCoordForm && (
        <form onSubmit={handleManualSubmit} className="mt-3 p-3 bg-gray-800 rounded-xl space-y-2">
          <p className="text-sm text-gray-400">Enter coordinates manually</p>
          <input
            type="number"
            step="any"
            placeholder="Latitude"
            value={manualLat}
            onChange={(e) => setManualLat(e.target.value)}
            className="w-full px-3 py-2 bg-gray-700 rounded-lg text-white text-sm"
          />
          <input
            type="number"
            step="any"
            placeholder="Longitude"
            value={manualLng}
            onChange={(e) => setManualLng(e.target.value)}
            className="w-full px-3 py-2 bg-gray-700 rounded-lg text-white text-sm"
          />
          <div className="flex gap-2">
            <button type="submit" className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-bold">
              Submit
            </button>
            <button
              type="button"
              onClick={() => setShowCoordForm(false)}
              className="flex-1 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-bold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && <p className="mt-2 text-center text-red-400 text-sm">{error}</p>}
    </div>
  )
}
