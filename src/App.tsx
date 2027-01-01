import { useEffect, useMemo, useRef, useState } from 'react'
import { config } from './config'
import { getLetter, type Letter } from './letters'
import { EnvelopeScene, SEAL_CLICKS, type EnvelopeStep } from './components/EnvelopeScene'
import { LetterView } from './components/LetterView'
import { AudioLayer } from './components/AudioLayer'
import { playSfx } from './audio'

const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      /* stockage indisponible : on continue sans persistance */
    }
  },
}

export default function App() {
  return (
    <>
      <AudioLayer />
      <Routes />
    </>
  )
}

function Routes() {
  // Retire le chemin de base du site (ex. /voeux sur GitHub Pages).
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
  let path = decodeURIComponent(window.location.pathname)
  if (base && path.startsWith(base)) path = path.slice(base.length)
  const slug = path.replace(/^\/+|\/+$/g, '').toLowerCase()

  if (!slug) return <Landing />
  const letter = slug.includes('/') ? undefined : getLetter(slug)
  if (!letter) return <NotFound />
  return <LetterExperience key={letter.id} letter={letter} />
}

const HINTS: Record<EnvelopeStep, { title: string; sub: string }> = {
  seal: { title: 'Casse le sceau de cire', sub: 'Clique sur le sceau rouge' },
  flap: { title: "Ouvre l'enveloppe", sub: 'Clique sur le rabat' },
  letter: { title: 'Tire la lettre', sub: 'Clique sur le papier qui dépasse' },
  pulled: { title: 'Ouverture…', sub: '' },
}

function LetterExperience({ letter }: { letter: Letter }) {
  const openedKey = `voeux:opened:${letter.id}`
  const signedKey = `voeux:signed:${letter.id}`
  const [phase, setPhase] = useState<'play' | 'read'>(() =>
    storage.get(openedKey) ? 'read' : 'play',
  )
  const [step, setStep] = useState<EnvelopeStep>('seal')
  const [sealLeft, setSealLeft] = useState(SEAL_CLICKS)
  const [fading, setFading] = useState(false)
  const [signedAt, setSignedAt] = useState<string | null>(() => storage.get(signedKey))
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  const pullLetter = () => {
    if (step !== 'letter') return
    playSfx('letter')
    setStep('pulled')
    timer.current = window.setTimeout(() => {
      setFading(true)
      storage.set(openedKey, new Date().toISOString())
      timer.current = window.setTimeout(() => setPhase('read'), 420)
    }, 620)
  }

  const sign = () => {
    const iso = new Date().toISOString()
    storage.set(signedKey, iso)
    setSignedAt(iso)
  }

  if (phase === 'read') {
    return <LetterView letter={letter} signedAt={signedAt} onSign={sign} />
  }

  const hint =
    step === 'seal' && sealLeft < SEAL_CLICKS && sealLeft > 0
      ? {
          title: HINTS.seal.title,
          sub: `Encore ${sealLeft} clic${sealLeft > 1 ? 's' : ''} sur le sceau…`,
        }
      : HINTS[step]
  const hintKey = step === 'seal' ? `seal-${sealLeft}` : step

  return (
    <div className={`play-screen${fading ? ' fading' : ''}`}>
      <Snow />
      <header className="play-head">
        <span className="play-badge">Pour {letter.to}</span>
      </header>
      <div className="canvas-wrap">
        <EnvelopeScene
          step={step}
          onSealHit={(left) => {
            playSfx('click')
            setSealLeft(left)
          }}
          onSeal={() => {
            playSfx('seal')
            setStep('flap')
          }}
          onFlap={() => {
            playSfx('flap')
            setStep('letter')
          }}
          onLetter={pullLetter}
        />
      </div>
      <div className="bottom-ui">
        <div className="hint" key={hintKey}>
          <div className="hint-title">{hint.title}</div>
          {hint.sub && <div className="hint-sub">{hint.sub}</div>}
        </div>
        <div className="steps" aria-hidden="true">
          {(['seal', 'flap', 'letter'] as const).map((s) => {
            const order = ['seal', 'flap', 'letter']
            const done = order.indexOf(step) > order.indexOf(s)
            const current = step === s
            return <span key={s} className={`step-dot${done ? ' done' : ''}${current ? ' current' : ''}`} />
          })}
        </div>
      </div>
    </div>
  )
}

function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        left: Math.random() * 100,
        delay: -Math.random() * 12,
        dur: 9 + Math.random() * 10,
        size: 2 + Math.random() * 4,
        drift: (Math.random() - 0.5) * 120,
        opacity: 0.25 + Math.random() * 0.5,
        key: i,
      })),
    [],
  )

  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.key}
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
              '--drift': `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

function Landing() {
  return (
    <div className="landing">
      <Snow />
      <div className="landing-icon">✉️</div>
      <h1>{config.siteTitle}</h1>
      <p>
        Ces vœux voyagent par lien personnel.
        <br />
        Ouvre le lien que tu as reçu pour découvrir ta lettre.
      </p>
    </div>
  )
}

function NotFound() {
  return (
    <div className="landing">
      <Snow />
      <div className="landing-icon">✉️</div>
      <h1>Lettre introuvable</h1>
      <p>
        Ce lien ne correspond à aucune lettre.
        <br />
        Vérifie le lien que tu as reçu.
      </p>
    </div>
  )
}
