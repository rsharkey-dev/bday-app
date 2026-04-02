'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ping, Team } from '@/lib/types'
import { TEAM_COLORS } from '@/lib/constants'
import { useSession } from '@/hooks/useSession'
import { useTeamRealtime } from '@/hooks/useTeamRealtime'
import { usePhotoRealtime } from '@/hooks/usePhotoRealtime'
import { useChatRealtime } from '@/hooks/useChatRealtime'
import TeamInfo from '@/components/seeker/TeamInfo'
import PingButton from '@/components/seeker/PingButton'
import PhotoUpload from '@/components/seeker/PhotoUpload'
import PhotoTimeline from '@/components/seeker/PhotoTimeline'
import ChatFeed from '@/components/seeker/ChatFeed'
import CollapsibleSection from '@/components/seeker/CollapsibleSection'

const GameMap = dynamic(() => import('@/components/map/GameMap'), { ssr: false })

export default function GamePage() {
  const router = useRouter()
  const { session, loading: sessionLoading } = useSession()
  const { pings, canPing, addPing } = useTeamRealtime({ teamId: session?.teamId ?? '' })
  const { photos } = usePhotoRealtime()
  const { messages } = useChatRealtime()

  const [boundary, setBoundary] = useState<[number, number][] | null>(null)
  const [teamColorMap, setTeamColorMap] = useState<Record<string, string>>({})
  const [lastDistance, setLastDistance] = useState<number | null>(null)

  useEffect(() => {
    if (!sessionLoading && !session) {
      router.replace('/')
    }
  }, [session, sessionLoading, router])

  useEffect(() => {
    if (!session) return

    fetch('/api/game/public')
      .then((r) => r.json())
      .then((data) => { if (data.boundary_polygon) setBoundary(data.boundary_polygon) })
      .catch(() => {})

    fetch('/api/teams')
      .then((r) => r.json())
      .then((teams: Team[]) => {
        const colorMap: Record<string, string> = {}
        teams.forEach((t, i) => { colorMap[t.id] = TEAM_COLORS[i % TEAM_COLORS.length] })
        setTeamColorMap(colorMap)
      })
      .catch(() => {})
  }, [session])

  function handleNewPing(ping: Ping) {
    addPing(ping)
    setLastDistance(ping.distance)
  }

  if (sessionLoading || !session) return null

  const teamColor = teamColorMap[session.teamId] ?? TEAM_COLORS[0]

  return (
    <main className="min-h-screen bg-gray-950 text-white flex flex-col">
      <TeamInfo teamName={session.teamName} teamColor={teamColor} displayName={session.displayName} />
      <GameMap boundary={boundary} pings={pings} teamColorMap={teamColorMap} photos={photos} />
      <div className="p-4 space-y-3">
        {lastDistance !== null && (
          <p className="text-center text-lg">Distance: {lastDistance}m</p>
        )}
        <PingButton
          teamId={session.teamId}
          seekerId={session.seekerId}
          canPing={canPing}
          displayName={session.displayName}
          onPingResult={handleNewPing}
        />
        <PhotoUpload teamId={session.teamId} seekerId={session.seekerId} seekerName={session.displayName} />
        <CollapsibleSection title="Chat" defaultOpen={true}>
          <ChatFeed messages={messages} session={session} />
        </CollapsibleSection>
        <CollapsibleSection title="Photos" defaultOpen={true}>
          <PhotoTimeline photos={photos} teamColorMap={teamColorMap} />
        </CollapsibleSection>
      </div>
    </main>
  )
}
