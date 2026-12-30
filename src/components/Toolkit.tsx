import { useState, type CSSProperties } from "react";
import { useLang } from "../useLang";
import { projects } from "./FeaturedWork";
import Credentials from "./Credentials";
import { HiddenMark } from "./Hunt";
import { Ghost } from "./Symbols";
import styles from "./Toolkit.module.css";

const IconSvg = ({ children }: { children: React.ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    className={styles.iconSvg}
  >
    {children}
  </svg>
);

/* Icono de texto para las marcas que se reconocen por su sigla (TS, JS, SQL) */
const TextIcon = ({ label, size = 10 }: { label: string; size?: number }) => (
  <IconSvg>
    <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" opacity="0.25" />
    <rect
      x="2"
      y="2"
      width="20"
      height="20"
      rx="3"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <text
      x="12"
      y="16.5"
      textAnchor="middle"
      fontFamily="monospace"
      fontWeight="900"
      fontSize={size}
      fill="currentColor"
    >
      {label}
    </text>
  </IconSvg>
);

const tools = [
  {
    key: "frontend",
    category: { en: "FRONTEND & UI", es: "FRONTEND & UI" },
    items: [
      {
        name: "React",
        icon: (
          <IconSvg>
            <circle cx="12" cy="12" r="2.5" fill="currentColor" />
            <ellipse
              cx="12"
              cy="12"
              rx="10"
              ry="3.8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <ellipse
              cx="12"
              cy="12"
              rx="10"
              ry="3.8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              transform="rotate(60 12 12)"
            />
            <ellipse
              cx="12"
              cy="12"
              rx="10"
              ry="3.8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              transform="rotate(120 12 12)"
            />
          </IconSvg>
        ),
      },
      {
        name: "Next.js",
        icon: (
          <IconSvg>
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M8.5 16V8l7.5 9.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              x1="15.2"
              y1="8"
              x2="15.2"
              y2="14"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </IconSvg>
        ),
      },
      { name: "Astro", icon: <TextIcon label="A" size={13} /> },
      { name: "HTML & CSS", icon: <TextIcon label="</>" size={9} /> },
      { name: "TypeScript", icon: <TextIcon label="TS" /> },
      { name: "JavaScript", icon: <TextIcon label="JS" /> },
      {
        name: "Tailwind CSS",
        icon: (
          <IconSvg>
            <path
              d="M12 6C9.33 6 7.67 7.33 7 10c1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C13.41 11 14.73 12 17 12c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.59 7 14.27 6 12 6zm-5 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C8.41 17 9.73 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.59 13 9.27 12 7 12z"
              fill="currentColor"
            />
          </IconSvg>
        ),
      },
      {
        name: "GSAP",
        icon: (
          <svg
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            className={styles.iconSvg}
          >
            <text
              x="1"
              y="17"
              fontFamily="monospace"
              fontWeight="900"
              fontSize="9"
              fill="currentColor"
            >
              GSAP
            </text>
          </svg>
        ),
      },
      {
        name: "Vite",
        icon: (
          <IconSvg>
            <path
              transform="scale(0.5) translate(-14 0)"
              d="M40.151 45.71c-.663.844-2.02.374-2.02-.699V34.708a2.26 2.26 0 0 0-2.262-2.262H24.493c-.92 0-1.457-1.04-.92-1.788l7.479-10.471c1.07-1.498 0-3.578-1.842-3.578H15.443c-.92 0-1.456-1.04-.92-1.788l9.696-13.576c.213-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.472c-1.07 1.497 0 3.578 1.842 3.578h11.376c.944 0 1.474 1.087.89 1.83L40.153 45.712z"
              fill="currentColor"
            />
          </IconSvg>
        ),
      },
      { name: "Three.js", icon: <TextIcon label="3D" size={11} /> },
      { name: "Leaflet", icon: <TextIcon label="MAP" size={8} /> },
    ],
  },
  {
    key: "backend",
    category: { en: "BACKEND & DATA", es: "BACKEND & DATOS" },
    items: [
      {
        name: "Node.js",
        icon: (
          <IconSvg>
            <path
              d="M12 2L3 7v10l9 5 9-5V7L12 2zm0 2.3l7 3.9v7.6l-7 3.9-7-3.9V8.2l7-3.9z"
              fill="currentColor"
            />
          </IconSvg>
        ),
      },
      {
        name: "Express.js",
        icon: (
          <IconSvg>
            <path
              d="M3 8h18M3 12h12M3 16h8"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              fill="none"
            />
          </IconSvg>
        ),
      },
      {
        name: "Python",
        icon: (
          <IconSvg>
            <path
              d="M12 2.5c-2.8 0-4.5.8-4.5 2.6V8h5v1H6.2C4.4 9 3 10.3 3 13s1.3 4 3 4h1.5v-2.6c0-1.9 1.6-3.4 3.5-3.4h3.3c1.6 0 2.7-1.2 2.7-2.7V5.1c0-1.6-1.6-2.6-4-2.6zm-1.7 1.7a.9.9 0 110 1.8.9.9 0 010-1.8z"
              fill="currentColor"
            />
            <path
              d="M12 21.5c2.8 0 4.5-.8 4.5-2.6V16h-5v-1h6.3c1.8 0 3.2-1.3 3.2-4s-1.3-4-3-4h-1.5v2.6c0 1.9-1.6 3.4-3.5 3.4H9.7C8.1 13 7 14.2 7 15.7v3.2c0 1.6 1.6 2.6 4 2.6zm1.7-1.7a.9.9 0 110-1.8.9.9 0 010 1.8z"
              fill="currentColor"
            />
          </IconSvg>
        ),
      },
      {
        name: "FastAPI",
        icon: (
          <IconSvg>
            <circle
              cx="12"
              cy="12"
              r="10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path d="M12.8 4.5L7 13h4.2l-.6 6.5L17 11h-4.4l.2-6.5z" fill="currentColor" />
          </IconSvg>
        ),
      },
      {
        name: "JWT",
        icon: (
          <IconSvg>
            <circle
              cx="12"
              cy="12"
              r="9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <line
              x1="12"
              y1="3"
              x2="12"
              y2="21"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M9 7l3 2 3-2M9 17l3-2 3 2"
              stroke="currentColor"
              strokeWidth="1.1"
              fill="none"
              strokeLinecap="round"
            />
          </IconSvg>
        ),
      },
      { name: "OAuth", icon: <TextIcon label="ID" size={11} /> },
      { name: "Groq API", icon: <TextIcon label="AI" size={11} /> },
      { name: "SQLAlchemy", icon: <TextIcon label="ORM" size={8} /> },
      {
        name: "PostgreSQL",
        icon: (
          <IconSvg>
            <ellipse
              cx="12"
              cy="7"
              rx="8"
              ry="4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M4 7v10c0 2.2 3.6 4 8 4s8-1.8 8-4V7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M4 12c0 2.2 3.6 4 8 4s8-1.8 8-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </IconSvg>
        ),
      },
      {
        name: "MySQL",
        icon: (
          <IconSvg>
            <ellipse
              cx="12"
              cy="6"
              rx="8"
              ry="3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M4 6v5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5V6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M4 11v5c0 1.9 3.6 3.5 8 3.5s8-1.6 8-3.5v-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </IconSvg>
        ),
      },
      {
        name: "Supabase",
        icon: (
          <IconSvg>
            <path d="M13 3L4 14h8l-1 7 9-11h-8l1-7z" fill="currentColor" />
          </IconSvg>
        ),
      },
    ],
  },
  {
    key: "devops",
    category: { en: "DEVOPS & INFRA", es: "DEVOPS & INFRA" },
    items: [
      {
        name: "Docker",
        icon: (
          <IconSvg>
            <rect x="5" y="9" width="3" height="3" rx=".5" fill="currentColor" />
            <rect x="9" y="9" width="3" height="3" rx=".5" fill="currentColor" />
            <rect x="13" y="9" width="3" height="3" rx=".5" fill="currentColor" />
            <rect x="9" y="5" width="3" height="3" rx=".5" fill="currentColor" />
            <path
              d="M2 13c1-4 5-4 8-3 2-2 6-2 8 0 2 0 3 1 3 3-1 3-4 4-8 4H7c-3 0-5-1-5-4z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
            />
          </IconSvg>
        ),
      },
      {
        name: "Linux",
        icon: (
          <IconSvg>
            <path
              d="M12 2a5 5 0 014 2c1 1.5 1 3 .5 5-.5 1.5-1 3-.5 4.5.5 1.5 1 2 .5 3-.5 1-2 1.5-4.5 1.5S8 17.5 7.5 16.5c-.5-1 0-1.5.5-3s-.5-3-.5-4.5C7 7.5 7 5.5 8 4a5 5 0 014-2z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <circle cx="10" cy="9" r="1" fill="currentColor" />
            <circle cx="14" cy="9" r="1" fill="currentColor" />
            <path
              d="M9 13.5s1 1.5 3 1.5 3-1.5 3-1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M8 19l-2 2M16 19l2 2"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </IconSvg>
        ),
      },
      {
        name: "Coolify",
        icon: (
          <IconSvg>
            <rect
              x="3"
              y="13"
              width="18"
              height="7"
              rx="2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <circle cx="6.5" cy="16.5" r="1" fill="currentColor" />
            <path
              d="M12 10V3m0 0L8.5 6.5M12 3l3.5 3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </IconSvg>
        ),
      },
      {
        name: "Cloudflare",
        icon: (
          <IconSvg>
            <path
              d="M16.5 18H7a4 4 0 01-.4-8 5.5 5.5 0 0110.3-1.3A3.9 3.9 0 0122 12.4 3.6 3.6 0 0118.4 18h-1.9z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </IconSvg>
        ),
      },
      {
        name: "Vercel",
        icon: (
          <IconSvg>
            <path d="M12 2L2 20h20L12 2z" fill="currentColor" />
          </IconSvg>
        ),
      },
      { name: "Railway", icon: <TextIcon label="RW" size={10} /> },
      { name: "GitHub Actions", icon: <TextIcon label="CI" size={11} /> },
      {
        name: "Bash",
        icon: (
          <IconSvg>
            <rect
              x="2"
              y="3"
              width="20"
              height="18"
              rx="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M6 8l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <line
              x1="12"
              y1="16"
              x2="18"
              y2="16"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </IconSvg>
        ),
      },
      {
        name: "Git / GitHub",
        icon: (
          <IconSvg>
            <path
              d="M21.7 11.3l-9-9a1 1 0 00-1.4 0l-2 2 2.5 2.5a1.2 1.2 0 011.5 1.5l2.4 2.4a1.2 1.2 0 011.1 2 1.2 1.2 0 01-1.2 1.2 1.2 1.2 0 01-1.2-1.2c0-.2 0-.4.1-.5L13 9.7v5.1a1.2 1.2 0 01.8 1.1A1.2 1.2 0 1112.6 15h-.1a1.2 1.2 0 01-1-1.2V9.6a1.2 1.2 0 01-.7-1.5L8.4 5.6l-6 6a1 1 0 000 1.4l9 9a1 1 0 001.4 0l8.9-8.9a1 1 0 000-1.8z"
              fill="currentColor"
            />
          </IconSvg>
        ),
      },
    ],
  },
  {
    key: "languages",
    category: { en: "LANGUAGES & TESTING", es: "LENGUAJES & PRUEBAS" },
    items: [
      {
        name: "Java",
        icon: (
          <IconSvg>
            <path
              d="M8.5 17s-.8.5.6.6c1.7.2 2.5.2 4.4-.2 0 0 .5.3 1.2.6-4.1 1.7-9.3-.1-6.2-1zm-.5-2.3s-.9.7.5.8c1.7.2 3.1.2 5.4-.3 0 0 .3.4 1 .5-4.8 1.4-10.1.1-6.9-1zM12.2 10.6c1 1.1-.3 2.2-.3 2.2s2.4-1.3 1.3-2.8c-1-1.4-1.8-2.1 2.4-4.5 0 0-6.5 1.6-3.4 5.1zM13 2s2.2 2.2-2.1 5.6c-3.4 2.7-.8 4.2 0 5.9-2-1.8-3.4-3.4-2.5-4.8C9.8 6.8 13.9 5.7 13 2z"
              fill="currentColor"
            />
          </IconSvg>
        ),
      },
      {
        name: "PHP",
        icon: (
          <IconSvg>
            <ellipse
              cx="12"
              cy="12"
              rx="10"
              ry="6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <text
              x="5"
              y="16"
              fontFamily="monospace"
              fontWeight="900"
              fontSize="8"
              fill="currentColor"
            >
              PHP
            </text>
          </IconSvg>
        ),
      },
      { name: "C++", icon: <TextIcon label="C++" size={8} /> },
      { name: "SQL", icon: <TextIcon label="SQL" size={8} /> },
      {
        name: "pytest",
        icon: (
          <IconSvg>
            <path
              d="M12 3l6 4-1.5 9.5a1 1 0 01-.6.8L12 19l-3.9-1.7a1 1 0 01-.6-.8L6 7l6-4z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M9.5 11.5l1.8 1.8 3.2-3.6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </IconSvg>
        ),
      },
      {
        name: "Vitest",
        icon: (
          <IconSvg>
            <path
              d="M12 3l6 4-1.5 9.5a1 1 0 01-.6.8L12 19l-3.9-1.7a1 1 0 01-.6-.8L6 7l6-4z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M10 9.5l2 5 2-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </IconSvg>
        ),
      },
      {
        name: "PHPUnit",
        icon: (
          <IconSvg>
            <rect
              x="3"
              y="4"
              width="18"
              height="16"
              rx="2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
            <path
              d="M7 11.5l2 2 3.5-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line
              x1="14.5"
              y1="15"
              x2="17.5"
              y2="15"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </IconSvg>
        ),
      },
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
      <Ghost of="joker" />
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
                      <span className={styles.iconWrap}>{item.icon}</span>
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
