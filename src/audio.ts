import { config, type TrackId } from './config'

export const TRACKS: Record<TrackId, { file: string; title: string; credit: string }> = {
  gymnopedie: {
    file: 'gymnopedie.mp3',
    title: 'Erik Satie — Gymnopédie n°1',
    credit: 'Robin Alciatore (Musopen, domaine public)',
  },
  'clair-de-lune': {
    file: 'clair-de-lune.mp3',
    title: 'Claude Debussy — Clair de lune',
    credit: 'Laurens Goedhart (CC BY 3.0)',
  },
  traumerei: {
    file: 'traumerei.mp3',
    title: 'Robert Schumann — Rêverie (Träumerei)',
    credit: 'Musopen (domaine public)',
  },
  canon: {
    file: 'canon.mp3',
    title: 'Johann Pachelbel — Canon en ré majeur',
    credit: 'Kevin MacLeod (CC BY 4.0)',
  },
}

export function currentTrack() {
  return TRACKS[config.audio.track] ?? TRACKS.gymnopedie
}

type SfxId = 'seal' | 'flap' | 'letter' | 'paper' | 'sign' | 'download' | 'click'

const SFX: Record<SfxId, { file: string; volume: number }[]> = {
  seal: [{ file: 'pop.mp3', volume: 1 }],
  flap: [{ file: 'whoosh.mp3', volume: 0.55 }],
  letter: [{ file: 'paper-slide.mp3', volume: 0.85 }],
  paper: [{ file: 'paper-touch.mp3', volume: 0.6 }],
  sign: [
    { file: 'stamp.mp3', volume: 0.9 },
    { file: 'shimmer.mp3', volume: 0.45 },
  ],
  download: [{ file: 'paper-touch.mp3', volume: 0.6 }],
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
let musicAudio: HTMLAudioElement | null = null
let fadeId: number | null = null

export function isMuted() {
  return muted
}

export function playSfx(id: SfxId) {
  if (muted || !config.audio.sfx) return
  for (const s of SFX[id]) {
    try {
      const audio = new Audio(`/sfx/${s.file}`)
      audio.volume = Math.max(0, Math.min(1, s.volume * config.audio.sfxVolume))
      void audio.play().catch(() => {})
    } catch {
      /* le navigateur a refusé la lecture : on continue sans son */
    }
  }
}

function fadeTo(target: number, ms: number, pauseAtEnd = false) {
  if (!musicAudio) return
  if (fadeId !== null) window.clearInterval(fadeId)
  const audio = musicAudio
  const startVolume = audio.volume
  const start = performance.now()
  fadeId = window.setInterval(() => {
    if (musicAudio !== audio) {
      if (fadeId !== null) window.clearInterval(fadeId)
      fadeId = null
      return
    }
    const k = Math.min(1, (performance.now() - start) / ms)
    audio.volume = Math.max(0, Math.min(1, startVolume + (target - startVolume) * k))
    if (k >= 1) {
      if (fadeId !== null) window.clearInterval(fadeId)
      fadeId = null
      if (pauseAtEnd) audio.pause()
    }
  }, 40)
}

export function startMusic() {
  if (muted || !config.audio.music || musicAudio) return
  const audio = new Audio(`/music/${currentTrack().file}`)
  audio.loop = true
  audio.preload = 'auto'
  audio.volume = 0
  musicAudio = audio
  void audio
    .play()
    .then(() => fadeTo(config.audio.musicVolume, 2000))
    .catch(() => {
      if (musicAudio === audio) musicAudio = null
    })
}

export function setMuted(value: boolean) {
  muted = value
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0')
  } catch {
    /* pas de stockage : le choix vaut pour la session */
  }
  if (value) {
    fadeTo(0, 350, true)
    return
  }
  if (config.audio.music) {
    if (!musicAudio) {
      startMusic()
    } else {
      void musicAudio.play().catch(() => {})
      fadeTo(config.audio.musicVolume, 900)
    }
  }
}
