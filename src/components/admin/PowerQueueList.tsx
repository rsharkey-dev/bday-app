'use client'

import { TeamPingQueueWithDef } from '@/lib/types'

interface Props {
  queue: TeamPingQueueWithDef[]
  onRefresh: () => void
}

export default function PowerQueueList({ queue, onRefresh }: Props) {
  if (queue.length === 0) {
    return <p className="text-xs text-gray-600">Queue empty</p>
  }

  async function handleDelete(id: string) {
    await fetch(`/api/admin/powers/queue/${id}`, { method: 'DELETE' })
    onRefresh()
  }

  async function handleSwap(indexA: number, indexB: number) {
    const a = queue[indexA]
    const b = queue[indexB]
    await fetch('/api/admin/powers/queue/reorder', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { id: a.id, position: b.position },
          { id: b.id, position: a.position },
        ],
      }),
    })
    onRefresh()
  }

  return (
    <div className="space-y-1">
      {queue.map((item, i) => (
        <div key={item.id} className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded px-3 py-1.5 gap-2">
          <span className="text-xs text-gray-500 w-5">#{i + 1}</span>
          <div className="flex-1 min-w-0">
            <span className="text-sm text-white">{item.power_definitions.name}</span>
            {item.granted_by_team_id && (
              <span className="text-xs text-gray-500 ml-2">external</span>
            )}
          </div>
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => handleSwap(i, i - 1)}
              disabled={i === 0}
              className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-0.5 rounded disabled:opacity-30"
            >
              ↑
            </button>
            <button
              onClick={() => handleSwap(i, i + 1)}
              disabled={i === queue.length - 1}
              className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-0.5 rounded disabled:opacity-30"
            >
              ↓
            </button>
            <button
              onClick={() => handleDelete(item.id)}
              className="text-xs bg-red-900 text-red-300 hover:bg-red-800 px-2 py-0.5 rounded"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
