'use client'

import { useState, useEffect } from 'react'
import { Session } from '@/lib/types'

const STORAGE_KEY = 'seeker-session'

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        setSession(JSON.parse(raw))
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
    setLoading(false)
  }, [])

  function saveSession(s: Session) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
    setSession(s)
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEY)
    setSession(null)
  }

  return { session, loading, saveSession, clearSession }
}
