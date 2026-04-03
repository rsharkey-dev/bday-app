'use client'

import { useEffect, useRef, useState } from 'react'
import { Message, Session } from '@/lib/types'

interface Props {
  messages: Message[]
  session: Session
}

function formatTime(dateStr: string): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'America/New_York',
  }).format(new Date(dateStr))
}

export default function ChatFeed({ messages, session }: Props) {
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [messages])

  async function handleSend() {
    const trimmed = body.trim()
    if (!trimmed || sending) return
    setSending(true)
    setBody('')
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: session.displayName,
        body: trimmed,
        seekerId: session.seekerId,
      }),
    })
    setSending(false)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleSend()
  }

  return (
    <div className="space-y-2">
      <div ref={containerRef} className="max-h-[40vh] overflow-y-auto space-y-1">
        {messages.length === 0 && (
          <p className="text-gray-500 text-sm text-center">No messages yet</p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className="bg-gray-900 rounded-lg px-3 py-2">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-medium text-white">{msg.display_name}</span>
              <span className="text-xs text-gray-500">{formatTime(msg.created_at)}</span>
            </div>
            <p className="text-sm text-gray-300 break-words">{msg.body}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={500}
          placeholder="Message..."
          className="flex-1 bg-gray-800 text-white text-sm rounded-lg px-3 py-2 outline-none placeholder-gray-500"
        />
        <button
          onClick={handleSend}
          disabled={!body.trim() || sending}
          className="bg-indigo-600 disabled:opacity-40 text-white text-sm font-medium px-4 rounded-lg"
        >
          Send
        </button>
      </div>
    </div>
  )
}
