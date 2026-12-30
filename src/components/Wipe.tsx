import { useEffect, useRef } from 'react'
import { play, type Burst } from '../burst'
import type { Skin } from '../skins'
import styles from './Wipe.module.css'

// En ms: cuándo la pantalla está tapada y se cambia la cara, y cuándo termina todo
export const WIPES: Record<Skin, { swap: number; end: number }> = {
  base: { swap: 560, end: 1150 },
  joker: { swap: 1440, end: 2210 },
  soul: { swap: 960, end: 1960 },
  luffy: { swap: 950, end: 3320 },
}

// En un hilo aparte: no se traba mientras la página arma la cara nueva
function Blast({ kind }: { kind: Burst }) {
  const holder = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const canvas = holder.current!.appendChild(document.createElement('canvas'))
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio, 1.5)
    canvas.width = width * dpr
    canvas.height = height * dpr
    const start = { kind, width, height, dpr, start: Date.now() }

    let stop: () => void
    if (canvas.transferControlToOffscreen) {
      const worker = new Worker(new URL('../burst.worker.ts', import.meta.url), { type: 'module' })
      const offscreen = canvas.transferControlToOffscreen()
      worker.postMessage({ ...start, canvas: offscreen }, [offscreen])
      stop = () => worker.terminate()
    } else stop = play(canvas.getContext('2d')!, start)

    return () => {
      stop()
      canvas.remove()
    }
  }, [kind])
  return <div ref={holder} className={styles.blast} />
}

const Souls = () => <>{[0, 1, 2, 3].map((i) => <i key={i} className={styles.soulFire} />)}</>

const SCENES: Record<Skin, JSX.Element> = {
  base: <i className={styles.sheet} />,
  joker: <Blast kind="joker" />,
  // La tarjeta de título del anime: silueta blanca, almas girando y corte al rojo
  soul: (
    <>
      <div className={styles.night}>
        <div className={styles.glow}><i /></div>
        <div className={styles.ring}><Souls /></div>
      </div>
      {[styles.top, styles.bottom].map((half) => (
        <div key={half} className={`${styles.card} ${half}`}>
          <i className={styles.ink} />
          <Souls />
        </div>
      ))}
      <i className={styles.scythe} />
    </>
  ),
  // El "to be continued" de los pétalos
  luffy: <Blast kind="luffy" />,
}

export default function Wipe({ to }: { to: Skin }) {
  return <div className={styles.wipe} aria-hidden="true">{SCENES[to]}</div>
}
