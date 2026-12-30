import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import ParticleCanvas from './ParticleCanvas'
import { useSkin } from './Skins'
import { useLang } from '../useLang'
import styles from './Hunt.module.css'

// Los tres lugares donde está escondido el logo de los Phantom Thieves
type Spot = 'about' | 'toolkit' | 'contact'
const TOTAL = 3

const HuntContext = createContext<{ found: Spot[]; find: (spot: Spot) => void }>({ found: [], find: () => {} })

// Letras recortadas de revista, como las calling cards. El lector de pantalla lee la frase entera
function Ransom({ text }: { text: string }) {
  let n = text.length
  return (
    <>
      <span className={styles.srOnly}>{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => (
          <span key={w} className={styles.word}>
            {[...word].map((letter, i) => {
              n = (n * 31 + letter.charCodeAt(0) + i) % 997
              return <span key={i} className={`${styles.letter} ${styles[`cut${n % 7}`]}`}>{letter}</span>
            })}
          </span>
        ))}
      </span>
    </>
  )
}

export function HuntProvider({ children }: { children: ReactNode }) {
  const { t } = useLang()
  const [found, setFound] = useState<Spot[]>([])
  const dialog = useRef<HTMLDialogElement>(null)
  const won = found.length === TOTAL

  const find = useCallback((spot: Spot) => {
    setFound((prev) => (prev.includes(spot) ? prev : [...prev, spot]))
  }, [])
  const value = useMemo(() => ({ found, find }), [found, find])

  useEffect(() => {
    if (!won) return
    // Deja ver cómo se arma el último antes de taparlo
    const id = setTimeout(() => dialog.current?.showModal(), 900)
    return () => clearTimeout(id)
  }, [won])

  return (
    <HuntContext.Provider value={value}>
      {children}
      {won && (
        <dialog ref={dialog} className={styles.prize} aria-labelledby="hunt-title" onClick={() => dialog.current?.close()}>
          <div className={styles.flip}>
            <div className={styles.front} aria-hidden="true">
              <img src="/figures/mark.webp" alt="" width={358} height={360} />
            </div>
            <div className={styles.back}>
              <p id="hunt-title" className={styles.to}><Ransom text={t.hunt.to} /></p>
              {t.hunt.lines.map((line) => (
                <p key={line} className={styles.line}><Ransom text={line} /></p>
              ))}
              <p className={styles.sign}><Ransom text={t.hunt.sign} /></p>
            </div>
          </div>
          <div className={styles.actions}>
            <a href="#contact" className={styles.reply}>{t.hunt.reply}</a>
            <button type="button" className={styles.close}>{t.hunt.close}</button>
          </div>
        </dialog>
      )}
    </HuntContext.Provider>
  )
}

// Los logos escondidos son parte de la cara de Persona 5
export function HiddenMark(props: { spot: Spot; className: string }) {
  return useSkin().skin === 'joker' ? <Mark {...props} /> : null
}

function Mark({ spot, className }: { spot: Spot; className: string }) {
  const { t } = useLang()
  const { found, find } = useContext(HuntContext)
  const ref = useRef<HTMLButtonElement>(null)
  const [near, setNear] = useState(false)
  const order = found.indexOf(spot) + 1

  // Sin mouse no hay cómo acercarse: se arma cuando se ve entero. No esperar al centro,
  // que la sección siguiente lo tapa antes de llegar
  useEffect(() => {
    if (!ref.current || !window.matchMedia('(hover: none)').matches) return
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { threshold: 1 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      className={`${styles.mark} ${className}`}
      aria-label={order ? `${t.hunt.label} ${order}/${TOTAL}` : t.hunt.label}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setNear(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setNear(false)}
      onFocus={() => setNear(true)}
      onBlur={() => setNear(false)}
      onClick={() => find(spot)}
    >
      <span className={styles.dust}>
        <ParticleCanvas shape="mark" open={near || order > 0} ink={spot === 'about'} />
      </span>
      {order > 0 && <span className={styles.count} aria-hidden="true">{order}/{TOTAL}</span>}
    </button>
  )
}
