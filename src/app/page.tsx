'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from '@/hooks/useSession'
import JoinForm from '@/components/seeker/JoinForm'
import { Session } from '@/lib/types'

export default function Home() {
  const { session, loading, saveSession } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (!loading && session) {
      router.replace('/game')
    }
  }, [loading, session, router])

  if (loading || session) return null

  function handleJoin(s: Session) {
    saveSession(s)
    router.push('/game')
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <h1 className="text-3xl font-bold mb-2">Find Ryan</h1>
      <p className="text-gray-500 mb-10 text-center">Enter your team code to join the hunt</p>
      <JoinForm onJoin={handleJoin} />
    </main>
  )
}
