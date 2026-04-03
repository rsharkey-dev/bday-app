'use client'

interface Props {
  onDismiss: () => void
}

export default function StormAdvancePopup({ onDismiss }: Props) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/70" style={{ zIndex: 10000 }}>
      <div className="bg-gray-900 border border-red-500 rounded-xl p-6 max-w-xs w-full mx-4 text-center shadow-2xl">
        <p className="text-2xl mb-2">The eye of the storm is closing!</p>
        <p className="text-sm text-gray-400 mb-4">Check the map for the new safe zone.</p>
        <button
          onClick={onDismiss}
          className="bg-red-600 hover:bg-red-500 text-white font-semibold py-2 px-6 rounded"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
