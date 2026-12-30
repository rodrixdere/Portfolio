import { useState, type CSSProperties } from "react";
import { useLang } from "../useLang";
import { projects } from "./FeaturedWork";
import Credentials from "./Credentials";
import { HiddenMark } from "./Hunt";
import ToolIcon from "./ToolIcon";
import styles from "./Toolkit.module.css";

// icon: id del logo dentro de public/tools.svg
const tools = [
  {
    key: "frontend",
    category: { en: "FRONTEND & UI", es: "FRONTEND & UI" },
    items: [
      { name: "React", icon: "react" },
      { name: "Next.js", icon: "nextdotjs" },
      { name: "Astro", icon: "astro" },
      { name: "HTML & CSS", icon: "html5" },
      { name: "TypeScript", icon: "typescript" },
      { name: "JavaScript", icon: "javascript" },
      { name: "Tailwind CSS", icon: "tailwindcss" },
      { name: "GSAP", icon: "gsap" },
      { name: "Vite", icon: "vite" },
      { name: "Three.js", icon: "threedotjs" },
      { name: "Leaflet", icon: "leaflet" },
      { name: "D3.js", icon: "d3" },
    ],
  },
  {
    key: "backend",
    category: { en: "BACKEND & DATA", es: "BACKEND & DATOS" },
    items: [
      { name: "Node.js", icon: "nodedotjs" },
      { name: "Express.js", icon: "express" },
      { name: "Python", icon: "python" },
      { name: "FastAPI", icon: "fastapi" },
      { name: "JWT", icon: "jsonwebtokens" },
      { name: "OAuth", icon: "oauth" },
      { name: "Groq API", icon: "groq" },
      { name: "SQLAlchemy", icon: "sqlalchemy" },
      { name: "Contentful", icon: "contentful" },
      { name: "PostgreSQL", icon: "postgresql" },
      { name: "MySQL", icon: "mysql" },
      { name: "Supabase", icon: "supabase" },
    ],
  },
  {
    key: "devops",
    category: { en: "DEVOPS & INFRA", es: "DEVOPS & INFRA" },
    items: [
      { name: "Docker", icon: "docker" },
      { name: "Linux", icon: "linux" },
      { name: "Coolify", icon: "coolify" },
      { name: "Cloudflare", icon: "cloudflare" },
      { name: "Vercel", icon: "vercel" },
      { name: "Railway", icon: "railway" },
      { name: "GitHub Actions", icon: "githubactions" },
      { name: "Bash", icon: "gnubash" },
      { name: "Git / GitHub", icon: "git" },
    ],
  },
  {
    key: "languages",
    category: { en: "LANGUAGES & TESTING", es: "LENGUAJES & PRUEBAS" },
    items: [
      { name: "Java", icon: "java" },
      { name: "PHP / PHPUnit", icon: "php" },
      { name: "C++", icon: "cplusplus" },
      { name: "pytest", icon: "pytest" },
      { name: "Vitest", icon: "vitest" },
    ],
  },
];

export default function Toolkit() {
  const { t, lang } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const project = projects.find((p) => p.num === picked);
  // Lo que usa el proyecto, en el orden en que se lee: así se enciende en cadena
  const lit = tools
    .flatMap((group) => group.items.map((item) => item.name))
    .filter((name) => project?.stack.includes(name));

  return (
    <section className={styles.toolkit} id="toolkit">
      <HiddenMark spot="toolkit" className={styles.mark} />
      <div className={styles.inner}>
        <h2 className={styles.label}>{t.toolkit.label}</h2>
        <div className={styles.picker}>
          <p className={styles.pickerHint} id="toolkit-pick">{t.toolkit.pick}</p>
          <div className={styles.chips} role="group" aria-labelledby="toolkit-pick">
            {projects.map((p) => (
              <button
                key={p.num}
                type="button"
                className={styles.chip}
                aria-pressed={p.num === picked}
                onClick={() => setPicked(p.num === picked ? null : p.num)}
              >
                {p.name}
              </button>
            ))}
            {project && (
              <a href={`#project-${project.num}`} className={styles.pickerLink}>
                {t.toolkit.view}
              </a>
            )}
          </div>
        </div>
        <div className={styles.grid}>
          {/* Los key vuelven a montar: la animación se repite con cada proyecto */}
          {picked && <span key={picked} className={styles.slash} aria-hidden="true" />}
          {tools.map((group) => (
            <div key={group.key} className={styles.group}>
              <h3 className={styles.groupTitle}>{group.category[lang]}</h3>
              <ul className={styles.list}>
                {group.items.map((item) => (
                  <li
                    key={item.name}
                    className={styles.item}
                    data-lit={project ? lit.includes(item.name) : undefined}
                    style={{ "--n": lit.indexOf(item.name) } as CSSProperties}
                  >
                    <span key={lit.includes(item.name) ? picked : "off"} className={styles.tool}>
                      <span className={styles.iconWrap}><ToolIcon id={item.icon} /></span>
                      <span className={styles.itemName}>{item.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <Credentials />
      </div>
    </section>
  );
}
