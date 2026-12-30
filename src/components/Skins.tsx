import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SECRETS, SKINS, applySkin, type Secret, type Skin } from '../skins'
import { useLang } from '../useLang'
import Wipe, { WIPES } from './Wipe'
import styles from './Skins.module.css'

const TOUCH = window.matchMedia('(hover: none)').matches

interface Skins {
  skin: Skin
  solved: Secret[]
  typed: string
  type: (text: string) => boolean
  change: (skin: Skin) => void
}

const SkinContext = createContext<Skins>({ skin: 'base', solved: [], typed: '', type: () => false, change: () => {} })
export const useSkin = () => useContext(SkinContext)

export function SkinProvider({ children }: { children: ReactNode }) {
  const [skin, setSkin] = useState<Skin>('base')
  const [solved, setSolved] = useState<Secret[]>([])
  const [typed, setTyped] = useState('')
  const [wipe, setWipe] = useState<{ to: Skin; n: number } | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const change = useCallback((to: Skin) => {
    const swap = () => {
      applySkin(to)
      setSkin(to)
      setSolved((prev) => (to === 'base' || prev.includes(to) ? prev : [...prev, to]))
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    timers.current.forEach(clearTimeout)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return swap()
    setWipe((prev) => ({ to, n: (prev?.n ?? 0) + 1 }))
    timers.current = [setTimeout(swap, WIPES[to].swap), setTimeout(() => setWipe(null), WIPES[to].end)]
  }, [])

  // En un ref: al teclear rápido llegan varias letras antes del próximo render
  const buffer = useRef('')
  const type = useCallback((text: string) => {
    const next = text.toLowerCase().slice(-12)
    const hit = SECRETS.find((s) => SKINS[s].words.some((w) => next.endsWith(w)))
    buffer.current = hit ? '' : next
    setTyped(buffer.current)
    if (hit) change(hit)
    return !!hit
  }, [change])

  // Escribir en cualquier parte de la página, menos en el formulario
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as Element).closest?.('input, textarea')) return
      type(buffer.current + e.key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [type])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  // Cada cara mide distinto: los símbolos de fondo giran según la posición de su sección
  useEffect(() => ScrollTrigger.refresh(), [skin])

  const value = useMemo(() => ({ skin, solved, typed, type, change }), [skin, solved, typed, type, change])
  return (
    <SkinContext.Provider value={value}>
      {children}
      {wipe && <Wipe key={wipe.n} to={wipe.to} />}
    </SkinContext.Provider>
  )
}

// Las pistas del pie de página
export function Riddles() {
  const { t } = useLang()
  const { skin, solved, typed, type, change } = useSkin()
  return (
    <footer className={styles.riddles}>
      <label className={styles.ask}>
        <span className={styles.intro}>{TOUCH ? t.skins.introTouch : t.skins.intro}</span>
        <input
          className={styles.input}
          value={typed}
          onChange={(e) => type(e.target.value) && e.target.blur()}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </label>
      <ul className={styles.list}>
        {SECRETS.map((secret) => (
          <li key={secret} className={styles.riddle}>
            <p>{t.skins.hints[secret]}</p>
            {solved.includes(secret) && (
              <button type="button" className={styles.answer} aria-pressed={secret === skin} onClick={() => change(secret)}>
                {secret}
              </button>
            )}
          </li>
        ))}
      </ul>
      {skin !== 'base' && (
        <button type="button" className={styles.back} onClick={() => change('base')}>{t.skins.back}</button>
      )}
    </footer>
  )
}
