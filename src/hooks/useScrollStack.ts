import { useEffect } from 'react'

// Cada sección se queda fija (sticky, en App.css) cuando se termina de leer
// y la siguiente le pasa por encima
export function useScrollStack() {
  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('[data-stack]')]

    // El CSS necesita el alto para saber dónde fijar las que no entran en pantalla
    let rest: number[] = []
    const ro = new ResizeObserver(() => {
      sections.forEach((s) => s.style.setProperty('--h', `${s.offsetHeight}px`))
      // Desde acá una sección ya tapa toda la pantalla, corte incluido
      rest = sections.map((s) =>
        s.dataset.stack === 'partial' ? -Infinity : parseFloat(getComputedStyle(s.firstElementChild!).scrollMarginTop) + 1,
      )
    })
    sections.forEach((s) => ro.observe(s))

    // Una sección tapada del todo se suelta: si no, sus partículas seguirían dibujándose atrás
    const onScroll = () => {
      const tops = sections.map((s) => s.getBoundingClientRect().top)
      sections.forEach((s, i) => s.toggleAttribute('data-covered', tops.some((top, j) => j > i && top <= rest[j])))
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    // Un ancla mide mal lo que está fijo: para medir se sueltan todas
    const root = document.documentElement
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a[href^="#"]')
      const target = link && document.getElementById(link.getAttribute('href')!.slice(1))
      if (!target) return
      e.preventDefault()
      root.toggleAttribute('data-jump', true)
      const top = target.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(target).scrollMarginTop)
      root.removeAttribute('data-jump')
      // A un proyecto se llega recorriendo: los anteriores se van apilando en el camino
      const glide = target.id.startsWith('project-') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top, behavior: glide ? 'smooth' : 'instant' })
      // Con teclado, el siguiente Tab sigue desde la sección y no desde el enlace
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
    document.addEventListener('click', onClick)

    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('click', onClick)
    }
  }, [])
}
