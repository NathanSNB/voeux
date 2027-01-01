import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { marked } from 'marked'
import { config } from '../config'
import type { Letter } from '../letters'
import { playSfx } from '../audio'

type Props = {
  letter: Letter
  signedAt: string | null
  onSign: () => void
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(iso),
  )
}

// Remplace {{days:AAAA-MM-JJ}} par le nombre de jours écoulés depuis cette date.
function fillDays(markdown: string): string {
  return markdown.replace(/\{\{days:(\d{4}-\d{2}-\d{2})\}\}/g, (_, date: string) => {
    const start = new Date(`${date}T00:00:00`).getTime()
    if (Number.isNaN(start)) return '?'
    const days = Math.floor((Date.now() - start) / 86400000)
    return days >= 0 ? `**${days}**` : '0'
  })
}

export function LetterView({ letter, signedAt, onSign }: Props) {
  const html = useMemo(
    () => marked.parse(fillDays(letter.markdown), { breaks: true, gfm: true }) as string,
    [letter.markdown],
  )
  const scrollRef = useRef<HTMLElement>(null)
  const [reachedEnd, setReachedEnd] = useState(false)
  const [burst, setBurst] = useState(0)

  useEffect(() => {
    playSfx('paper')
  }, [])

  // Lettre courte : tout est déjà visible, pas besoin d'indice de défilement.
  useEffect(() => {
    const el = scrollRef.current
    if (el && el.scrollHeight <= el.clientHeight + 48) setReachedEnd(true)
  }, [html])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el || reachedEnd) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 48) setReachedEnd(true)
  }

  const handleSign = () => {
    onSign()
    setBurst((b) => b + 1)
    playSfx('sign')
  }

  return (
    <div className="letter-screen">
      <header className="letter-top">Pour {letter.to}</header>
      <main className="paper-wrap">
        <div className="tape tape-left" aria-hidden="true" />
        <div className="tape tape-right" aria-hidden="true" />
        <article className="paper" ref={scrollRef} onScroll={onScroll}>
          <div className="paper-inner">
            <div className="md" dangerouslySetInnerHTML={{ __html: html }} />

            {letter.requireSignature ? (
              <section className="contract">
                <h3>{letter.contractTitle}</h3>
                <p>{letter.contractText}</p>
                {signedAt ? (
                  <div className="contract-done">
                    <div className="wax-stamp">
                      <span>{config.signedLabel}</span>
                    </div>
                    <p className="signed-line">
                      Signé par <strong>{letter.to}</strong>
                      <br />
                      le {formatDate(signedAt)}
                    </p>
                  </div>
                ) : (
                  <button type="button" className="sign-btn" onClick={handleSign}>
                    ✍️ {config.signatureLabel}
                  </button>
                )}
              </section>
            ) : (
              <footer className="letter-end">
                <span className="letter-end-line">Avec tout mon cœur,</span>
                <span className="letter-end-name">{letter.from}</span>
              </footer>
            )}
          </div>
        </article>
        {!reachedEnd && <div className="scroll-hint">Fais défiler la lettre ↓</div>}
      </main>
      {burst > 0 && <Confetti key={burst} />}
    </div>
  )
}

const CONFETTI_COLORS = ['#ffd166', '#ff6b6b', '#7ee0c3', '#b28dff', '#ff9d5c', '#fff1c9']

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 64 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        dur: 2.2 + Math.random() * 1.8,
        dx: (Math.random() - 0.5) * 260,
        rot: (Math.random() - 0.5) * 1080,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        w: 7 + Math.random() * 7,
        h: 10 + Math.random() * 8,
      })),
    [],
  )

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.h,
              background: p.color,
              '--dur': `${p.dur}s`,
              '--delay': `${p.delay}s`,
              '--dx': `${p.dx}px`,
              '--rot': `${p.rot}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
