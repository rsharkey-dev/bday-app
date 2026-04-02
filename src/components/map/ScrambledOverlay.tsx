'use client'

import { useEffect, useRef } from 'react'

export default function ScrambledOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationId: number

    function drawStatic() {
      const w = canvas!.width
      const h = canvas!.height
      const imageData = ctx!.createImageData(w, h)
      const data = imageData.data

      for (let i = 0; i < data.length; i += 4) {
        const v = Math.random() * 255
        data[i] = v
        data[i + 1] = v
        data[i + 2] = v
        data[i + 3] = 200
      }

      ctx!.putImageData(imageData, 0, 0)
      animationId = requestAnimationFrame(drawStatic)
    }

    function resize() {
      canvas!.width = canvas!.offsetWidth
      canvas!.height = canvas!.offsetHeight
    }

    resize()
    drawStatic()

    return () => cancelAnimationFrame(animationId)
  }, [])

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center z-[1000] rounded-lg overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      <div className="relative z-10 text-center px-4 py-3 bg-black/60 rounded-lg">
        <p className="text-white font-bold text-xl">Scrambled!</p>
        <p className="text-white text-sm mt-1">Ping again to regain your map</p>
      </div>
    </div>
  )
}
