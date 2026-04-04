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
import { useScrambledEffect } from '@/hooks/useScrambledEffect'
import { usePickupRealtime } from '@/hooks/usePickupRealtime'
import { useStormRealtime } from '@/hooks/useStormRealtime'
import TeamInfo from '@/components/seeker/TeamInfo'
import PingButton from '@/components/seeker/PingButton'
import PhotoUpload from '@/components/seeker/PhotoUpload'
import PhotoTimeline from '@/components/seeker/PhotoTimeline'
import ChatFeed from '@/components/seeker/ChatFeed'
import CollapsibleSection from '@/components/seeker/CollapsibleSection'
import PowerInventory from '@/components/seeker/PowerInventory'
import ScrambledOverlay from '@/components/map/ScrambledOverlay'
import StormAdvancePopup from '@/components/seeker/StormAdvancePopup'
import WelcomePopup from '@/components/seeker/WelcomePopup'

const GameMap = dynamic(() => import('@/components/map/GameMap'), { ssr: false })

export default function GamePage() {
  const router = useRouter()
  const { session, loading: sessionLoading } = useSession()
  const { canPing, addPing } = useTeamRealtime({ teamId: session?.teamId ?? '' })
  const { isScrambled } = useScrambledEffect({ teamId: session?.teamId ?? '' })
  const { photos } = usePhotoRealtime()
  const { messages } = useChatRealtime()
  const { pickups } = usePickupRealtime()
  const { circleCenter, circleRadius, circlePhase, justAdvanced, dismissAdvance } = useStormRealtime()

  const [boundary, setBoundary] = useState<[number, number][] | null>(null)
  const [teamColorMap, setTeamColorMap] = useState<Record<string, string>>({})
  const [teams, setTeams] = useState<Team[]>([])
  const [lastDistance, setLastDistance] = useState<number | null>(null)
  const [lastDirection, setLastDirection] = useState<string | null>(null)
  const [foundPower, setFoundPower] = useState<string | null>(null)
  const [teamMarkers, setTeamMarkers] = useState<{ teamId: string; teamName: string; lat: number; lng: number; color: string }[]>([])
  const [showWelcome, setShowWelcome] = useState(false)

  useEffect(() => {
    if (!sessionLoading && !session) {
      router.replace('/')
    }
    if (!sessionLoading && session && !localStorage.getItem('welcome_seen')) {
      setShowWelcome(true)
    }
  }, [session, sessionLoading, router])

  // Force welcome popup open whenever game hasn't started
  useEffect(() => {
    if (circlePhase < 1) {
      setShowWelcome(true)
    }
  }, [circlePhase])

  function dismissWelcome() {
    if (circlePhase < 1) return
    localStorage.setItem('welcome_seen', '1')
    setShowWelcome(false)
    dismissAdvance()
  }

  useEffect(() => {
    if (!session) return

    fetch('/api/game/public')
      .then((r) => r.json())
      .then((data) => { if (data.boundary_polygon) setBoundary(data.boundary_polygon) })
      .catch(() => {})

    fetch('/api/teams')
      .then((r) => r.json())
      .then((data: Team[]) => {
        const colorMap: Record<string, string> = {}
        data.forEach((t, i) => { colorMap[t.id] = TEAM_COLORS[i % TEAM_COLORS.length] })
        setTeamColorMap(colorMap)
        setTeams(data)
      })
      .catch(() => {})
  }, [session])

  function handleUav(markers: { teamId: string; teamName: string; lat: number; lng: number }[]) {
    setTeamMarkers(markers.map((m) => ({ ...m, color: teamColorMap[m.teamId] ?? '#888' })))
  }

  function handleNewPing(ping: Ping, direction?: string, claimedPickup?: { powerName: string; pickupId: string }) {
    addPing(ping)
    setLastDistance(ping.distance)
    setLastDirection(direction ?? null)
    if (claimedPickup) {
      setFoundPower(claimedPickup.powerName)
      setTimeout(() => setFoundPower(null), 4000)
    }
  }

  if (sessionLoading || !session) return null

  const teamColor = teamColorMap[session.teamId] ?? TEAM_COLORS[0]

  return (
    <main className="min-h-screen bg-gray-950 text-white flex flex-col">
      <TeamInfo teamName={session.teamName} teamColor={teamColor} displayName={session.displayName} />
      {showWelcome && <WelcomePopup onDismiss={dismissWelcome} gameStarted={circlePhase >= 1} />}
      {justAdvanced && !showWelcome && <StormAdvancePopup onDismiss={dismissAdvance} />}
      <div className="relative">
        <GameMap
          boundary={boundary}
          pings={[]}
          teamColorMap={teamColorMap}
          photos={photos}
          pickups={pickups}
          stormCircle={circleCenter && circleRadius != null ? { center: circleCenter, radius: circleRadius } : null}
          teamMarkers={teamMarkers}
        />
        {isScrambled && <ScrambledOverlay />}
      </div>
      <div className="p-4 space-y-3">
        {foundPower && (
          <p className="text-center text-lg font-bold text-amber-400">You found a power: {foundPower}!</p>
        )}
        {lastDistance !== null && (
          <p className="text-center text-lg">Distance: {lastDistance}m{lastDirection ? ` · ${lastDirection}` : ''}</p>
        )}
        <PingButton
          teamId={session.teamId}
          seekerId={session.seekerId}
          canPing={canPing}
          displayName={session.displayName}
          onPingResult={(ping, direction, claimedPickup) => handleNewPing(ping, direction, claimedPickup)}
        />
        <PhotoUpload teamId={session.teamId} seekerId={session.seekerId} seekerName={session.displayName} />
        <CollapsibleSection title="Powers" defaultOpen={false}>
          <PowerInventory teamId={session.teamId} teams={teams} onUav={handleUav} />
        </CollapsibleSection>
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
