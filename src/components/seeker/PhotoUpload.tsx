'use client'

import { useRef, useState } from 'react'
import imageCompression from 'browser-image-compression'
import { getCurrentPosition } from '@/lib/geo'

interface Props {
  teamId: string
  seekerId: string
  seekerName: string
}

type Status = 'idle' | 'compressing' | 'uploading' | 'done' | 'error'

export default function PhotoUpload({ teamId, seekerId, seekerName }: Props) {
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // Reset input so same file can be re-selected on retry
    e.target.value = ''

    setError(null)

    try {
      setStatus('compressing')
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.15,
        maxWidthOrHeight: 800,
        fileType: 'image/webp',
        useWebWorker: true,
      })

      setStatus('uploading')
      const { lat, lng } = await getCurrentPosition()

      const fd = new FormData()
      fd.append('file', compressed, 'photo.webp')
      fd.append('teamId', teamId)
      fd.append('seekerId', seekerId)
      fd.append('seekerName', seekerName)
      fd.append('lat', String(lat))
      fd.append('lng', String(lng))

      const res = await fetch('/api/photos', { method: 'POST', body: fd })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? 'Upload failed')
      }

      setStatus('done')
      setTimeout(() => setStatus('idle'), 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setStatus('error')
    }
  }

  function handleClick() {
    if (status === 'error') {
      setStatus('idle')
      setError(null)
      return
    }
    fileInputRef.current?.click()
  }

  const isDisabled = status === 'compressing' || status === 'uploading'

  const buttonLabel =
    status === 'idle' ? 'Take Photo' :
    status === 'compressing' ? 'Compressing...' :
    status === 'uploading' ? 'Uploading...' :
    status === 'done' ? 'Sent!' :
    'Error — Tap to Retry'

  return (
    <div className="w-full">
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={fileInputRef}
        className="hidden"
        onChange={handleFile}
      />
      <button
        onClick={handleClick}
        disabled={isDisabled}
        className={`w-full py-3 rounded-xl text-base font-bold transition-colors ${
          isDisabled
            ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
            : status === 'done'
            ? 'bg-green-700 text-white'
            : status === 'error'
            ? 'bg-red-700 hover:bg-red-600 text-white'
            : 'bg-green-600 hover:bg-green-500 active:bg-green-700 text-white'
        }`}
      >
        {buttonLabel}
      </button>
      {error && <p className="mt-2 text-center text-red-400 text-sm">{error}</p>}
    </div>
  )
}
