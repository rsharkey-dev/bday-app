'use client'

interface Props {
  teamName: string
  teamColor: string
  displayName: string
}

export default function TeamInfo({ teamName, teamColor, displayName }: Props) {
  return (
    <div className="p-4 flex items-center gap-3 border-b border-gray-800">
      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: teamColor }} />
      <div>
        <span className="font-bold text-white">{teamName}</span>
        <span className="text-gray-400 text-sm ml-2">Playing as {displayName}</span>
      </div>
    </div>
  )
}
