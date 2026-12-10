'use client'

import questions from '@/data/questions.json'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

type Card = {
  id: string
  mode: string
  heat: 1 | 2 | 3
  text: string
  drink: boolean
  audience: 'both' | 'couple' | 'group'
}
type Mode = [string, string, string]
type Choice<T> = { value: T; label: string }
type CardStyle = React.CSSProperties & { '--tilt'?: string; '--glow'?: string }

const allCards = (Array.isArray(questions) ? questions : []).filter((card): card is Card => {
  if (!card || typeof card !== 'object') return false
  const item = card as Partial<Card>
  return typeof item.id === 'string' && typeof item.mode === 'string' &&
    typeof item.text === 'string' && item.text.trim().length > 0 &&
    [1, 2, 3].includes(item.heat as number) && typeof item.drink === 'boolean' &&
    ['both', 'couple', 'group'].includes(item.audience as string)
})

const MODES: Mode[] = [
  ['mix', '🎲', 'Mix it up'], ['confess', '🗣', 'Confess'],
  ['most_likely', '🎯', 'Most likely to'], ['never_have_i', '🙈', 'Never have I ever'],
  ['hot_takes', '🔥', 'Hot takes'], ['dare', '😈', 'Dares'], ['flags', '🚩', 'Red or green flag'],
]
const MODE_NAMES: Record<string, string> = Object.fromEntries(MODES.map(([id, icon, label]) => [id, `${icon} ${label}`]))
const HEATS: Choice<number>[] = [
  { value: 1, label: '🌶 Mild' }, { value: 2, label: '🔥 Spicy' }, { value: 3, label: '🔥🔥 Unfiltered' },
]
const AUDIENCES: Choice<string>[] = [
  { value: 'any', label: 'Anyone' }, { value: 'couple', label: 'Couple' }, { value: 'group', label: 'Group' },
]
const COFFEE_URL = 'https://buymeacoffee.com/pamojaai'
const HEAT_ICONS = ['🌶', '🔥', '🔥🔥']

function shuffle<T>(items: T[]) {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index--) {
    const target = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[target]] = [copy[target], copy[index]]
  }
  return copy
}

function SupportLink({ className = '' }: { className?: string }) {
  return <a className={`pill-button yellow support-cta ${className}`} href={COFFEE_URL} target="_blank" rel="noopener noreferrer">☕ Support us</a>
}

function ChoiceGroup<T extends string | number>({
  title, values, selected, onChange, groupLabel,
}: {
  title: string
  values: Choice<T>[]
  selected: T
  onChange: (value: T) => void
  groupLabel: string
}) {
  return (
    <fieldset className="choice-field">
      <legend>{title}</legend>
      <div className="choice-list" role="group" aria-label={groupLabel}>
        {values.map((choice) => (
          <button key={choice.value} type="button" className="choice-button" aria-pressed={selected === choice.value} onClick={() => onChange(choice.value)}>
            {choice.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function CoffeeMascot() {
  return (
    <div className="coffee-mascot" aria-hidden="true">
      <span className="steam steam-one" /><span className="steam steam-two" />
      <span className="cup-handle" /><span className="cup-body"><i className="eye eye-left" /><i className="eye eye-right" /><i className="smile" /></span>
      <span className="cup-saucer" />
    </div>
  )
}

export default function SpillGame() {
  const [mode, setMode] = useState('mix')
  const [audience, setAudience] = useState('any')
  const [heat, setHeat] = useState(1)
  const [drinking, setDrinking] = useState(false)
  const [playerInput, setPlayerInput] = useState('')
  const [players, setPlayers] = useState<string[]>([])
  const [deck, setDeck] = useState<Card[]>([])
  const [index, setIndex] = useState(0)
  const [completed, setCompleted] = useState(0)
  const [screen, setScreen] = useState<'setup' | 'deck' | 'end'>('setup')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [nudgeVisible, setNudgeVisible] = useState(false)
  const [shareLabel, setShareLabel] = useState('Share')
  const [ageOpen, setAgeOpen] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const [supportShown, setSupportShown] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [dragX, setDragX] = useState(0)
  const [isFlying, setIsFlying] = useState(false)
  const [demoIndex, setDemoIndex] = useState(0)
  const [confetti, setConfetti] = useState<{ id: number; x: number; y: number; rotate: number; color: string; delay: number }[]>([])
  const cardRef = useRef<HTMLDivElement>(null)
  const dragStart = useRef<number | null>(null)
  const locked = useRef(false)

  const demoCards = useMemo(() => allCards.filter((card) => card.text), [])
  const currentCard = deck[index]
  const progress = deck.length ? Math.min(index / deck.length, 1) * 100 : 0
  const modeValues: Choice<string>[] = MODES.map(([value, icon, label]) => ({ value, label: `${icon} ${label}` }))

  useEffect(() => {
    if (!demoCards.length) return
    const timer = window.setInterval(() => setDemoIndex((current) => (current + 1) % demoCards.length), 3800)
    return () => window.clearInterval(timer)
  }, [demoCards])

  useEffect(() => {
    if (heat > 1) {
      let hasAgeGate = false
      try { hasAgeGate = window.localStorage.getItem('age18') === '1' } catch { /* Storage can be unavailable in private contexts. */ }
      if (!hasAgeGate) setAgeOpen(true)
    }
  }, [heat])

  useEffect(() => {
    if (completed >= 4) setNudgeVisible(true)
  }, [completed])

  const finish = useCallback(() => {
    setScreen('end')
    if (!supportShown) {
      setSupportShown(true)
      setSupportOpen(true)
    }
  }, [supportShown])

  const advance = useCallback(() => {
    const nextIndex = index + 1
    const nextCompleted = completed + 1
    setIndex(nextIndex)
    setCompleted(nextCompleted)
    if (nextCompleted === 10 && !supportShown) {
      setSupportShown(true)
      setSupportOpen(true)
    }
    if (nextIndex >= deck.length) finish()
  }, [completed, deck.length, finish, index, supportShown])

  const makeConfetti = useCallback(() => {
    const colors = ['var(--pink)', 'var(--yellow)', 'var(--aqua)', 'var(--violet)']
    setConfetti(Array.from({ length: 30 }, (_, id) => ({
      id, x: (Math.random() - 0.5) * 420, y: 180 + Math.random() * 260,
      rotate: Math.random() * 720 - 360, color: colors[id % colors.length], delay: Math.random() * 100,
    })))
    window.setTimeout(() => setConfetti([]), 1100)
  }, [])

  const fly = useCallback((direction: 1 | -1) => {
    const card = cardRef.current
    if (!card || locked.current) return
    locked.current = true
    card.style.setProperty('--fly-x', `${direction * (window.innerWidth + 240)}px`)
    card.style.setProperty('--fly-rotate', `${direction * 32}deg`)
    setIsFlying(true)
    if (direction > 0) makeConfetti()
    else if (drinking) {
      setToast('Take a sip 🍻')
      window.setTimeout(() => setToast(''), 1800)
    }
    window.setTimeout(() => {
      setIsFlying(false)
      setDragX(0)
      advance()
      locked.current = false
    }, 430)
  }, [advance, drinking, makeConfetti])

  const act = useCallback((direction: 1 | -1) => {
    if (screen === 'deck' && !locked.current) fly(direction)
  }, [fly, screen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (event.key === 'Escape') {
        if (ageOpen) setAgeOpen(false)
        if (supportOpen) setSupportOpen(false)
        if (shareOpen) setShareOpen(false)
        return
      }
      if (screen !== 'deck' || ageOpen || supportOpen || shareOpen || target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
      if (event.key === 'ArrowRight' || event.key === ' ') { event.preventDefault(); act(1) }
      if (event.key === 'ArrowLeft') act(-1)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [act, ageOpen, screen, shareOpen, supportOpen])

  const getCardText = (card: Card) => {
    let text = card.text
    if (players.length) return text.replace(/\{player\}/g, players[completed % players.length])
    text = text.replace(/\{player\},\s*/g, '')
    return text.charAt(0).toUpperCase() + text.slice(1)
  }

  const startGame = () => {
    const playerNames = playerInput.split(',').map((name) => name.trim()).filter(Boolean).slice(0, 10)
    const pool = allCards.filter((card) => (mode === 'mix' || card.mode === mode) && card.heat <= heat && (audience === 'any' || card.audience === 'both' || card.audience === audience))
    if (!pool.length) { setError('No cards here yet. Try another vibe or heat.'); return }
    setError('')
    const sorted = pool.map((card) => [card, Math.random() - (card.heat === heat ? 0.6 : 0)] as const).sort((a, b) => a[1] - b[1]).map(([card]) => card)
    setPlayers(playerNames)
    setDeck(sorted)
    setIndex(0)
    setCompleted(0)
    setToast('')
    setNudgeVisible(false)
    setScreen('deck')
    locked.current = false
  }

  const acceptAge = () => {
    try { window.localStorage.setItem('age18', '1') } catch { /* Continue without persistent storage. */ }
    setAgeOpen(false)
  }
  const rejectAge = () => { setHeat(1); setAgeOpen(false) }

  const shareCopy = 'Spill the tea. Skip the small talk. Free question cards for game night.'
  const share = async () => {
    const shareData = { title: 'Spill', text: shareCopy, url: window.location.href }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
        setShareOpen(false)
      } else {
        await navigator.clipboard.writeText(shareData.url)
        setShareLabel('Link copied!')
      }
    } catch { /* The share sheet can be dismissed without completing. */ }
  }
  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setShareLabel('Link copied!')
    } catch {
      setShareLabel('Copy unavailable')
    }
  }
  const shareOnWhatsApp = () => {
    const message = `${shareCopy} ${window.location.href}`
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
  }

  const resetToSetup = () => { setScreen('setup'); setShareLabel('Share') }
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (locked.current) return
    dragStart.current = event.clientX
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null || locked.current) return
    setDragX(event.clientX - dragStart.current)
  }
  const onPointerUp = () => {
    if (dragStart.current === null) return
    dragStart.current = null
    if (dragX > 90) fly(1)
    else if (dragX < -90) fly(-1)
    else {
      setDragX(0)
      if (cardRef.current) cardRef.current.classList.add('card-spring-back')
      window.setTimeout(() => cardRef.current?.classList.remove('card-spring-back'), 460)
    }
  }

  const setHeatChoice = (value: number) => setHeat(value)
  const sampleCard = demoCards.length ? demoCards[demoIndex % demoCards.length] : null
  const demoText = sampleCard?.text.replace(/\{player\},\s*/, '') ?? 'Add some cards!'

  return (
    <>
      <div className="orb orb-pink" aria-hidden="true" /><div className="orb orb-aqua" aria-hidden="true" /><div className="orb orb-yellow" aria-hidden="true" />
      <header className="topbar"><div className="page-width topbar-inner"><a className="brand" href="#top" aria-label="Spill home"><span className="brand-mark" aria-hidden="true">💬</span> Spill</a><div className="topbar-actions"><button type="button" className="pill-button aqua top-share" onClick={() => { setShareLabel('Share'); setShareOpen(true) }} aria-haspopup="dialog">↗ Share</button><SupportLink className="top-support" /></div></div></header>
      <main className="page-width" id="top">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> THE GAME NIGHT STARTER</div><h1 id="hero-title">Spill the tea.<br /><span>Skip the small talk.</span></h1><p>Swipe-style question cards for date nights, drunk nights and new friends. No sign-up. No downloads. Free.</p><div className="hero-actions"><a className="pill-button pink" href="#play">Play now <span aria-hidden="true">↗</span></a></div><ul className="chips" aria-label="Great for"><li>Couples</li><li>Friend groups</li><li>First dates</li><li>Pregames</li><li>Road trips</li><li>Strangers</li></ul></div>
          <div className="demo-stage" aria-label="Sample question card">
            <div className="demo-sparkle sparkle-one" aria-hidden="true">✳</div><div className="demo-sparkle sparkle-two" aria-hidden="true">✦</div>
            <div className="demo-card" key={sampleCard?.id ?? 'empty'}><span className="demo-label">{sampleCard ? `${MODE_NAMES[sampleCard.mode] ?? sampleCard.mode}` : '🗣 Confess'}</span><p>{demoText}</p><div className="demo-footer"><span>Swipe right to answer</span><span aria-hidden="true">→</span></div></div>
          </div>
        </section>

        <section className="how" aria-label="How it works">
          <article><span className="step-icon pink-icon" aria-hidden="true">1.</span><h2>Pick your vibe</h2><p>Confess, dares, red flags and more.</p></article>
          <article><span className="step-icon aqua-icon" aria-hidden="true">2.</span><h2>Set the heat</h2><p>From cheeky to unfiltered.</p></article>
          <article><span className="step-icon yellow-icon" aria-hidden="true">3.</span><h2>Swipe and spill</h2><p>Answer it or skip it. Skips can cost a sip.</p></article>
        </section>

        <section className="play-panel" id="play" aria-labelledby="game-title">
          {screen === 'setup' && <div className="setup-screen">
            <div className="section-kicker">YOUR NIGHT, YOUR RULES</div><h2 id="game-title">Game on <span aria-hidden="true">🎉</span></h2>
            <ChoiceGroup title="Pick a vibe" groupLabel="Game modes" values={modeValues} selected={mode} onChange={setMode} />
            <ChoiceGroup title="Who’s playing?" groupLabel="Audience" values={AUDIENCES} selected={audience} onChange={setAudience} />
            <ChoiceGroup title="Set the heat" groupLabel="Heat level" values={HEATS} selected={heat} onChange={setHeatChoice} />
            <label className="name-field"><span>Add names (optional, comma separated)</span><input type="text" value={playerInput} onChange={(event) => setPlayerInput(event.target.value)} placeholder="Ama, Leo, Sam" autoComplete="off" /></label>
            <button type="button" className={`drink-toggle ${drinking ? 'is-on' : ''}`} aria-pressed={drinking} onClick={() => setDrinking((value) => !value)}>🍻 Drinking mode</button>
            <button type="button" className="pill-button pink deal-button" onClick={startGame}>Deal the cards <span aria-hidden="true">→</span></button>
            <p className="form-error" role="alert">{error}</p>
          </div>}

          {screen === 'deck' && <div className="deck-screen">
            <div className="turn-label">{players.length ? `Your turn, ${players[completed % players.length]} 👉` : ''}</div>
            <div className="card-stack">
              <div className="card-ghost ghost-back" /><div className="card-ghost ghost-front" />
              {currentCard && <div ref={cardRef} className={`question-card ${isFlying ? 'card-flying ' : ''}${dragX > 0 ? 'drag-right' : dragX < 0 ? 'drag-left' : ''}`} style={{ '--tilt': `${dragX / 18}deg`, '--glow': `${Math.min(Math.abs(dragX) / 100, 1)}` } as CardStyle} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
                <span className="swipe-stamp stamp-done" style={{ opacity: Math.max(0, dragX / 100) }}>DONE</span><span className="swipe-stamp stamp-skip" style={{ opacity: Math.max(0, -dragX / 100) }}>SKIP</span>
                <div className="card-meta"><span>{MODE_NAMES[currentCard.mode] ?? currentCard.mode}</span><span>{currentCard.drink ? '🍻 ' : ''}{HEAT_ICONS[currentCard.heat - 1]}</span></div>
                <p className="card-question">{getCardText(currentCard)}</p>
                <div className="card-meta card-bottom"><span>Swipe to choose</span><span>Card {index + 1} of {deck.length}</span></div>
              </div>}
              <div className="confetti-layer" aria-hidden="true">{confetti.map((piece) => <i key={piece.id} style={{ '--x': `${piece.x}px`, '--y': `${piece.y}px`, '--rotate': `${piece.rotate}deg`, '--color': piece.color, '--delay': `${piece.delay}ms` } as React.CSSProperties} />)}</div>
            </div>
            <div className="progress-track" role="progressbar" aria-label="Game progress" aria-valuemin={0} aria-valuemax={deck.length} aria-valuenow={index}><span style={{ width: `${progress}%` }} /></div>
            <p className="game-toast" aria-live="polite">{toast}</p>
            <div className="game-controls"><button type="button" className="pill-button outline" onClick={() => act(-1)}>⏭ Skip</button><button type="button" className="pill-button aqua" onClick={() => act(1)}>✅ Answered</button><button type="button" className="pill-button yellow" onClick={resetToSetup}>⚙ Vibe</button></div>
            {nudgeVisible && <div className="in-game-support"><a className="pill-button yellow support-cta" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">☕ Enjoying Spill? Support us</a></div>}
          </div>}

          {screen === 'end' && <div className="end-screen"><div className="end-confetti" aria-hidden="true">✦ ✷ ✦</div><h2>You spilled {completed} cards! 🎉</h2><p>What a night.</p><div className="game-controls end-controls"><button type="button" className="pill-button pink" onClick={resetToSetup}>Play again</button><button type="button" className="pill-button aqua" onClick={() => { setShareLabel('Share'); setShareOpen(true) }}>↗ Share with friends</button><a className="pill-button yellow support-cta" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">☕ Support us</a></div></div>}
        </section>

        <section className="support-panel" aria-labelledby="support-title"><div className="support-flower" aria-hidden="true">✳</div><div><p className="section-kicker">GOOD VIBES ARE ON US</p><h2 id="support-title">Keep Spill free <span aria-hidden="true">❤️</span></h2><p>Spill has no ads and no sign-ups. Your support pays for servers and new decks as we grow.</p><a className="pill-button plum-button support-cta" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">☕ Support us <span aria-hidden="true">↗</span></a></div></section>
      </main>
      <footer className="site-footer">Play responsibly. 18+ for spicy decks. Never drink and drive.<br />We don’t collect any personal data.</footer>

      {ageOpen && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setAgeOpen(false) }}><section className="modal-card age-modal" role="dialog" aria-modal="true" aria-labelledby="age-title"><div className="modal-flame" aria-hidden="true">🔥</div><h2 id="age-title">Heads up 🔥</h2><p>This gets juicy. Are you 18 or older?</p><button type="button" className="pill-button pink modal-primary" onClick={acceptAge}>Yes, I’m 18+</button><button type="button" className="text-button" onClick={rejectAge}>Keep it mild</button></section></div>}
      {supportOpen && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSupportOpen(false) }}><section className="modal-card support-modal" role="dialog" aria-modal="true" aria-labelledby="support-modal-title"><CoffeeMascot /><h2 id="support-modal-title">Help keep Spill free</h2><p>No ads, no sign-ups, just good game nights. Your support keeps the servers running and brings new decks to the table.</p><a className="pill-button yellow support-cta modal-primary" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">☕ Support us</a><button type="button" className="text-button" onClick={() => setSupportOpen(false)}>Maybe later</button></section></div>}
      {shareOpen && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setShareOpen(false) }}><section className="modal-card share-modal" role="dialog" aria-modal="true" aria-labelledby="share-modal-title"><div className="share-mark" aria-hidden="true">↗</div><h2 id="share-modal-title">Bring your people</h2><p>Game night is better with friends. Share Spill and get the conversation going.</p><div className="share-actions"><button type="button" className="pill-button pink modal-primary" onClick={share}>Share with…</button><button type="button" className="pill-button aqua modal-primary" onClick={copyShareLink}>{shareLabel === 'Link copied!' ? 'Link copied!' : 'Copy invite link'}</button><button type="button" className="pill-button yellow modal-primary" onClick={shareOnWhatsApp}>Send on WhatsApp</button></div><p className="share-status" role="status" aria-live="polite">{shareLabel === 'Copy unavailable' ? 'Clipboard access is unavailable in this browser.' : shareLabel === 'Link copied!' ? 'Invite link copied. Send it to your group chat.' : ''}</p><button type="button" className="text-button" onClick={() => setShareOpen(false)}>Close</button></section></div>}
    </>
  )
}
