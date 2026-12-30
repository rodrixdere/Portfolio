import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Scene from './Scene'
import Sea from './Sea'
import { useSkin } from './Skins'
import type { Secret } from '../skins'
import styles from './Symbols.module.css'

gsap.registerPlugin(ScrollTrigger)
// Guarda scrollRestoration al cargar y lo repone en cada refresh: pisaría el 'manual' de main.tsx
ScrollTrigger.clearScrollMemory('manual')
ScrollTrigger.config({ ignoreMobileResize: true })

const IMAGES: Record<Secret, string> = {
  soul: '/figures/sun-ink.webp',
  joker: '/figures/mark.webp',
  luffy: '/figures/sunny.webp',
}

// Símbolo de fondo de una sección. En la original hay uno de cada cara, como pista;
// en las demás solo queda el propio, en Sobre mí
export function Ghost({ of, home }: { of: Secret; home?: boolean }) {
  const { skin } = useSkin()
  const ref = useRef<HTMLImageElement>(null)
  const shown = skin === 'base' ? of : home ? skin : null

  // El sol rueda con el scroll; los otros apenas se mecen
  useEffect(() => {
    if (!ref.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const turn = shown === 'soul' ? 45 : 7
    const tween = gsap.fromTo(
      ref.current,
      { rotate: -turn },
      {
        rotate: turn,
        ease: 'none',
        scrollTrigger: { trigger: ref.current.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      },
    )
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [shown])

  return shown && <img key={shown} ref={ref} src={IMAGES[shown]} alt="" loading="lazy" className={`${styles.ghost} ${home ? styles.home : styles[shown]}`} />
}

// Con qué cierra la página cada cara
export function Finale() {
  const { skin } = useSkin()
  if (skin === 'base') return null
  return (
    <div className={`${styles.finale} ${skin === 'joker' ? styles.logo : ''}`}>
      <div className={skin === 'luffy' ? styles.below : styles.around}>
        {skin === 'luffy' ? <Sea /> : <Scene key={skin} of={skin} />}
      </div>
    </div>
  )
}
