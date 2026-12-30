import { HiddenMark } from './Hunt'
import { Ghost } from './Symbols'
import { useLang } from '../useLang'
import styles from './About.module.css'

export default function About() {
  const { t } = useLang()

  return (
    <section className={styles.about} id="about">
      <Ghost of="soul" home />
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