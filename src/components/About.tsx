import { HiddenMark } from './Hunt'
import { Ghost } from './Symbols'
import ToolIcon from './ToolIcon'
import { useLang } from '../useLang'
import styles from './About.module.css'

// Logos de fondo de la cara original, en los huecos del texto
const logos = [
  { id: 'typescript', at: { top: '10%', left: '39%' } },
  { id: 'git', at: { top: '43%', left: '21%' } },
  { id: 'docker', at: { top: '62%', right: '6%' } },
  { id: 'java', at: { top: '40%', left: '33%' } },
  { id: 'linux', at: { top: '55%', left: '42%' } },
  { id: 'nodedotjs', at: { top: '27%', left: '43%' } },
  { id: 'postgresql', at: { top: '62%', right: '27%' } },
]

export default function About() {
  const { t } = useLang()

  return (
    <section className={styles.about} id="about">
      <Ghost of="soul" home />
      <div className={styles.logos} aria-hidden="true">
        {logos.map(({ id, at }) => <span key={id} style={at}><ToolIcon id={id} /></span>)}
      </div>
      <HiddenMark spot="about" className={styles.mark} />

      <div className={styles.inner}>
        <div className={styles.grid}>
          <div className={styles.heading}>
            <span className={styles.hi}>{t.about.hi}</span>
            <span className={styles.there}>{t.about.there}</span>
          </div>
          <div className={styles.bio}>
            <p>{t.about.p1}</p>
            <p>{t.about.p2}</p>
            <p>{t.about.p3}</p>
          </div>
        </div>

        <div className={styles.stats}>
          {t.about.pillars.map((p) => (
            <div key={p.big} className={styles.stat}>
              <span className={styles.statNum}>{p.big}</span>
              <span className={styles.statLabel}>{p.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}