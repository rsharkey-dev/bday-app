'use client'

import { TeamPowerInventoryWithDef } from '@/lib/types'

interface Props {
  inventory: TeamPowerInventoryWithDef[]
}

export default function PowerInventoryList({ inventory }: Props) {
  const unused = inventory.filter(item => !item.used)

  if (unused.length === 0) {
    return <p className="text-xs text-gray-600">No unused powers</p>
  }

  return (
    <div className="space-y-1">
      {unused.map(item => (
        <div key={item.id} className="flex items-center justify-between bg-gray-800 border border-gray-700 rounded px-3 py-1.5">
          <span className="text-sm text-white">{item.power_definitions.name}</span>
          <span className={`text-xs ${item.power_definitions.type === 'positive' ? 'text-green-400' : 'text-red-400'}`}>
            {item.power_definitions.type}
          </span>
        </div>
      ))}
    </div>
  )
}
