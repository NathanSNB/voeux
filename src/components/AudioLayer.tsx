import { useEffect, useState } from 'react'
import { config } from '../config'
import { currentTrack, isMuted, playSfx, setMuted, startMusic } from '../audio'

export function AudioLayer() {
  const [muted, setMutedState] = useState(isMuted())
  const enabled = config.audio.music || config.audio.sfx

  useEffect(() => {
    if (!config.audio.music) return
    const onGesture = () => startMusic()
    window.addEventListener('pointerdown', onGesture)
    window.addEventListener('keydown', onGesture)
    return () => {
      window.removeEventListener('pointerdown', onGesture)
      window.removeEventListener('keydown', onGesture)
    }
  }, [])

  if (!enabled) return null

  const track = currentTrack()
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
      aria-label={muted ? 'Activer le son' : 'Couper le son'}
      aria-pressed={muted}
      title={muted ? 'Activer le son' : `Couper le son — ${track.title}`}
    >
      <span aria-hidden="true">{muted ? '🔇' : '🎵'}</span>
    </button>
  )
}
