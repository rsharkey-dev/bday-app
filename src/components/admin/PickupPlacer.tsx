'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, useMapEvents } from 'react-leaflet'
import { supabase } from '@/lib/supabase/client'
import { MAP_CENTER, MAP_ZOOM } from '@/lib/constants'
import { PowerDefinition, PowerPickup } from '@/lib/types'

type PickupWithDef = PowerPickup & { power_definitions: { id: string; slug: string; name: string } }

function ClickHandler({ onPlace }: { onPlace: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPlace(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

export default function PickupPlacer() {
  const [powers, setPowers] = useState<PowerDefinition[]>([])
  const [pickups, setPickups] = useState<PickupWithDef[]>([])
  const [selectedSlug, setSelectedSlug] = useState('')
  const [placing, setPlacing] = useState(false)

  useEffect(() => {
    fetch('/api/powers')
      .then((r) => r.json())
      .then((data: PowerDefinition[]) => {
        setPowers(data)
        if (data.length > 0) setSelectedSlug(data[0].slug)
      })
      .catch(() => {})

    fetch('/api/admin/pickups')
      .then((r) => r.json())
      .then((data: PickupWithDef[]) => setPickups(data))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const channel = supabase
      .channel('admin-pickup-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'power_pickups' },
        () => {
          fetch('/api/admin/pickups')
            .then((r) => r.json())
            .then((data: PickupWithDef[]) => setPickups(data))
            .catch(() => {})
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'power_pickups' },
        () => {
          fetch('/api/admin/pickups')
            .then((r) => r.json())
            .then((data: PickupWithDef[]) => setPickups(data))
            .catch(() => {})
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'power_pickups' },
        () => {
          fetch('/api/admin/pickups')
            .then((r) => r.json())
            .then((data: PickupWithDef[]) => setPickups(data))
            .catch(() => {})
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function handlePlace(lat: number, lng: number) {
    if (!selectedSlug || placing) return
    setPlacing(true)
    try {
      const res = await fetch('/api/admin/pickups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng, powerSlug: selectedSlug }),
      })
      if (res.ok) {
        const newPickup = await res.json()
        // Refetch to get joined power_definitions
        const all = await fetch('/api/admin/pickups').then((r) => r.json())
        setPickups(all)
        void newPickup
      }
    } finally {
      setPlacing(false)
    }
  }

  async function handleDelete(pickupId: string) {
    await fetch(`/api/admin/pickups/${pickupId}`, { method: 'DELETE' })
    setPickups((prev) => prev.filter((p) => p.id !== pickupId))
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2 items-center">
        <select
          value={selectedSlug}
          onChange={(e) => setSelectedSlug(e.target.value)}
          className="bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm flex-1"
        >
          {powers.map((p) => (
            <option key={p.slug} value={p.slug}>{p.name}</option>
          ))}
        </select>
        <span className="text-xs text-gray-400">{placing ? 'Placing…' : 'Click map to place'}</span>
      </div>

      <div className="h-72 w-full rounded-lg overflow-hidden border border-gray-700">
        <MapContainer
          center={MAP_CENTER}
          zoom={MAP_ZOOM}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ClickHandler onPlace={handlePlace} />
          {pickups.map((pickup) => {
            const claimed = pickup.claimed_by_team_id !== null
            return (
              <CircleMarker
                key={pickup.id}
                center={[pickup.lat, pickup.lng]}
                radius={8}
                pathOptions={{
                  color: claimed ? '#6b7280' : '#f59e0b',
                  fillColor: claimed ? '#6b7280' : '#f59e0b',
                  fillOpacity: claimed ? 0.3 : 0.6,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-sm space-y-1">
                    <p className="font-semibold">{pickup.power_definitions?.name ?? 'Unknown'}</p>
                    <p className="text-gray-500">{claimed ? 'Claimed' : 'Unclaimed'}</p>
                    {!claimed && (
                      <button
                        onClick={() => handleDelete(pickup.id)}
                        className="text-red-500 hover:text-red-400 text-xs"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            )
          })}
        </MapContainer>
      </div>

      <p className="text-xs text-gray-500">
        {pickups.filter((p) => !p.claimed_by_team_id).length} unclaimed · {pickups.filter((p) => p.claimed_by_team_id).length} claimed
      </p>
    </div>
  )
}
