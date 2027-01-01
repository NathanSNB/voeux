import { config } from './config'

type SfxId = 'seal' | 'flap' | 'letter' | 'paper' | 'sign' | 'click'

const SFX: Record<SfxId, { file: string; volume: number }[]> = {
  seal: [{ file: 'pop.mp3', volume: 1 }],
  flap: [{ file: 'whoosh.mp3', volume: 0.55 }],
  letter: [{ file: 'paper-slide.mp3', volume: 0.85 }],
  paper: [{ file: 'paper-touch.mp3', volume: 0.6 }],
  sign: [
    { file: 'stamp.mp3', volume: 0.9 },
    { file: 'shimmer.mp3', volume: 0.45 },
  ],
  click: [{ file: 'click.mp3', volume: 0.5 }],
}

const MUTE_KEY = 'voeux:muted'

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

let muted = readMuted()

export function isMuted() {
  return muted
}

export function playSfx(id: SfxId) {
  if (muted || !config.audio.sfx) return
  for (const s of SFX[id]) {
    try {
      const audio = new Audio(`${import.meta.env.BASE_URL}sfx/${s.file}`)
      audio.volume = Math.max(0, Math.min(1, s.volume * config.audio.sfxVolume))
      void audio.play().catch(() => {})
    } catch {
      /* le navigateur a refusé la lecture : on continue sans son */
    }
  }
}

export function setMuted(value: boolean) {
  muted = value
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0')
  } catch {
    /* pas de stockage : le choix vaut pour la session */
  }
}
