'use client'

interface Props {
  onDismiss: () => void
}

const rules = [
  {
    emoji: '📡',
    text: <><strong>Ping</strong> tells you the distance from the target.</>,
  },
  {
    emoji: '🍺',
    text: <>To <strong>recharge your ping</strong>, upload a photo of your team at a bar. Sharkey reviews it and recharges you.</>,
  },
  {
    emoji: '⚡',
    text: <><strong>Power-ups</strong> are scattered on the map — some will help your team, others will hurt opponents.</>,
  },
  {
    emoji: '📍',
    text: <>To <strong>claim a power-up</strong>, send a ping from the map marker&apos;s location.</>,
  },
  {
    emoji: '🍻',
    text: <>Buy Sharkey a beer (<strong>Venmo $8</strong>) and he&apos;ll gift your team a random power-up.</>,
  },
  {
    emoji: '🌀',
    text: <>The <strong>play area shrinks</strong> Fortnite-style at Sharkey&apos;s discretion — watch the map.</>,
  },
  {
    emoji: '🙅',
    text: <><strong>Don&apos;t be a weiner</strong> and use location services to find other players.</>,
  },
]

export default function WelcomePopup({ onDismiss }: Props) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/70" style={{ zIndex: 10000 }}>
      <div className="bg-gray-900 border border-blue-500 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl max-h-[85vh] overflow-y-auto">
        <h2 className="text-2xl font-bold text-center mb-1">How to Play 🎂</h2>
        <p className="text-gray-400 text-sm text-center mb-5">Read this before you ping!</p>

        <ul className="space-y-4 mb-6">
          {rules.map((rule, i) => (
            <li key={i} className="flex gap-3 text-sm leading-snug">
              <span className="text-xl shrink-0">{rule.emoji}</span>
              <span className="text-gray-200">{rule.text}</span>
            </li>
          ))}
        </ul>

        <div className="bg-yellow-500/10 border border-yellow-400 rounded-lg p-3 mb-6">
          <p className="text-yellow-300 text-sm font-semibold text-center">
            ⚠️ ACCEPT LOCATION SHARING when prompted — otherwise ping won&apos;t work!
          </p>
        </div>

        <button
          onClick={onDismiss}
          className="w-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          Let&apos;s Go!
        </button>
      </div>
    </div>
  )
}
