import { useEffect, useRef } from 'react'
import styles from './Cursor.module.css'

// Un punto en lugar del cursor del sistema. Crece sobre lo que se puede tocar
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const dot = ref.current
    if (!dot || window.matchMedia('(hover: none)').matches) return

    const onMove = (e: MouseEvent) => {
      dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`
      dot.dataset.shown = ''
    }
    const onOver = (e: MouseEvent) => {
      dot.toggleAttribute('data-link', !!(e.target as Element).closest('a, button'))
    }
    const onLeave = () => { delete dot.dataset.shown }

    window.addEventListener('mousemove', onMove)
    document.addEventListener('mouseover', onOver)
    document.documentElement.addEventListener('mouseleave', onLeave)

    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseover', onOver)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return <div ref={ref} className={styles.cursor} />
}
