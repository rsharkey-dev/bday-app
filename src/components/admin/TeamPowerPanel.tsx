'use client'

import { useState, useCallback } from 'react'
import { TeamPowerInventoryWithDef, TeamPingQueueWithDef, TeamShieldWithDef } from '@/lib/types'
import PowerInventoryList from './PowerInventoryList'
import PowerQueueList from './PowerQueueList'

interface PowerData {
  inventory: TeamPowerInventoryWithDef[]
  queue: TeamPingQueueWithDef[]
  shields: TeamShieldWithDef[]
}

export default function TeamPowerPanel({ teamId }: { teamId: string }) {
  const [expanded, setExpanded] = useState(false)
  const [data, setData] = useState<PowerData | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/teams/${teamId}/powers`)
    const json = await res.json()
    setData(json)
    setLoading(false)
  }, [teamId])

  function toggle() {
    if (!expanded && !data) fetchData()
    setExpanded(e => !e)
  }

  return (
    <div className="mt-3 border-t border-gray-700 pt-3">
      <button
        onClick={toggle}
        className="text-sm text-gray-400 hover:text-white flex items-center gap-1"
      >
        <span>{expanded ? '▾' : '▸'}</span>
        <span>Powers</span>
      </button>

      {expanded && (
        <div className="mt-2 space-y-3">
          {loading && <p className="text-sm text-gray-500">Loading...</p>}

          {data && (
            <>
              <section>
                <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">
                  Inventory ({data.inventory.filter(i => !i.used).length})
                </p>
                <PowerInventoryList inventory={data.inventory} />
              </section>

              <section>
                <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">
                  Ping Queue ({data.queue.length})
                </p>
                <PowerQueueList queue={data.queue} onRefresh={fetchData} />
              </section>

              <section>
                <p className="text-xs uppercase tracking-wide text-gray-500 mb-1">
                  Shields ({data.shields.length})
                </p>
                {data.shields.length === 0 ? (
                  <p className="text-xs text-gray-600">No active shields</p>
                ) : (
                  <div className="space-y-1">
                    {data.shields.map(shield => (
                      <div key={shield.id} className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded px-3 py-1.5">
                        <span className="text-sm text-white">{shield.power_definitions.name}</span>
                        <span className="text-xs text-blue-400">active</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  )
}
