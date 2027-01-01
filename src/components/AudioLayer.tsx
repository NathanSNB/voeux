import { useState } from 'react'
import { config } from '../config'
import { isMuted, playSfx, setMuted } from '../audio'

export function AudioLayer() {
  const [muted, setMutedState] = useState(isMuted())

  if (!config.audio.sfx) return null

  const toggle = () => {
    const next = !muted
    setMuted(next)
    setMutedState(next)
    playSfx('click')
  }

  return (
    <button
      type="button"
      className={`audio-toggle${muted ? ' muted' : ''}`}
      onClick={toggle}
      aria-label={muted ? 'Activer les sons' : 'Couper les sons'}
      aria-pressed={muted}
      title={muted ? 'Activer les sons' : 'Couper les sons'}
    >
      <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
    </button>
  )
}
