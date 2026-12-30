import {
  useEffect,
  useRef,
  useState,
  CSSProperties,
  PointerEvent,
  ReactNode,
} from "react";
import { Lang } from "../i18n";
import { useLang } from "../useLang";
import styles from "./FeaturedWork.module.css";

interface Project {
  num: string;
  name: string;
  tags: string;
  /* Nombres tal como salen en Toolkit: ahí se encienden al elegir el proyecto */
  stack: string[];
  url: string;
  /* Nombre del recorrido grabado en /public/projects/ (.mp4 y su portada .webp).
     Va en vez del iframe: pesa mucho menos y no depende de que el sitio se deje embeber */
  video?: string;
  /* El proyecto no es un sitio web — no hay nada que embeber en la preview */
  noPreview?: boolean;
  /* Reemplaza al hostname en la barra del navegador */
  chromeLabel?: Record<Lang, string>;
  /* Lo que ocupa el lugar de la preview cuando noPreview */
  diagram?: ReactNode;
  desc: Record<Lang, string>;
}

/* DocWizard es un CLI — en vez de una preview del sitio, la card corre una
   sesión de terminal. El texto sale del bloque Demo del README del paquete. */
const CMD = "docwizard --scan ./my-app";

const OUTPUT: { text: string; tone: "dim" | "ok" }[] = [
  { text: "Scanning /home/user/my-app...", tone: "dim" },
  { text: "✓ Scan complete.", tone: "ok" },
  { text: "Name: Aula Joven", tone: "dim" },
  { text: "Roles: admin, estudiante, profesor", tone: "dim" },
  { text: "Login detected.", tone: "dim" },
  { text: "Generating guide... done", tone: "dim" },
  { text: "✓ USER_GUIDE.md written.", tone: "ok" },
];

function DocwizardTerminal() {
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(0);
  const [lines, setLines] = useState(0);
  const [running, setRunning] = useState(false);

  // Arranca al entrar en pantalla — si corriera al montar, se llegaría
  // a la card con la animación ya terminada
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTyped(CMD.length);
      setLines(OUTPUT.length);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRunning(true);
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Tecleo del comando. Rápido a propósito: la secuencia entera tiene que
  // terminar en ~1s o el lector se queda esperando para ver de qué va el proyecto
  useEffect(() => {
    if (!running || typed >= CMD.length) return;
    const id = setTimeout(() => setTyped((n) => n + 1), 16);
    return () => clearTimeout(id);
  }, [running, typed]);

  // Salida, línea por línea, una vez tecleado el comando
  useEffect(() => {
    if (!running || typed < CMD.length || lines >= OUTPUT.length) return;
    const id = setTimeout(() => setLines((n) => n + 1), lines === 0 ? 140 : 85);
    return () => clearTimeout(id);
  }, [running, typed, lines]);

  const done = lines >= OUTPUT.length;

  return (
    <div className={styles.terminal} ref={ref}>
      <p className={styles.termCmd}>
        <span className={styles.termPrompt}>$</span> {CMD.slice(0, typed)}
        {typed < CMD.length && <span className={styles.caret} />}
      </p>

      {OUTPUT.slice(0, lines).map((l) => (
        <p
          key={l.text}
          className={`${styles.termLine} ${l.tone === "ok" ? styles.termOk : styles.termDim}`}
        >
          {l.text}
        </p>
      ))}

      {done && (
        <p className={styles.termCmd}>
          <span className={styles.termPrompt}>$</span>{" "}
          <span className={styles.caret} />
        </p>
      )}
    </div>
  );
}

export const projects: Project[] = [
  {
    num: "01",
    name: "AULA JOVEN",
    stack: ["React", "Vite", "Tailwind CSS", "Node.js", "Express.js", "JWT", "PostgreSQL", "Supabase", "Vercel", "Railway", "Git / GitHub"],
    tags: "FULLSTACK / REACT · NODE.JS · POSTGRESQL · SUPABASE",
    url: "https://aulajoven.org",
    desc: {
      en: "Educational platform built for a Costa Rican foundation to replace their paper-based workflow. Built end to end, including course management, enrollment, authentication and role-based access for students, teachers and administrators.",
      es: "Plataforma educativa construida para una fundación costarricense para reemplazar su flujo de trabajo en papel. Hecha de extremo a extremo: gestión de cursos, matrícula, autenticación y acceso por rol para estudiantes, profesores y administradores.",
    },
  },
  {
    num: "02",
    name: "iKS",
    stack: ["Astro", "HTML & CSS", "TypeScript", "D3.js", "Groq API", "Contentful", "Cloudflare", "Git / GitHub"],
    tags: "FREELANCE / ASTRO · TYPESCRIPT · CLOUDFLARE WORKERS · GROQ API",
    url: "https://iks.services",
    video: "iks",
    desc: {
      en: "Bilingual website for a Costa Rican recruiting firm. I designed and built it on my own. Vacancies come from the system the firm already uses, get translated automatically with a second model checking each line, and the site updates itself when one opens or closes.",
      es: "Sitio bilingüe para una firma costarricense de reclutamiento, diseñado y construido por mi cuenta. Las vacantes salen del sistema que la firma ya usa, se traducen solas con un segundo modelo que revisa cada línea, y el sitio se actualiza cuando una abre o cierra.",
    },
  },
  {
    num: "03",
    name: "DOCWIZARD",
    stack: ["Node.js", "TypeScript", "Groq API", "Git / GitHub"],
    tags: "OPEN SOURCE / NODE.JS · TYPESCRIPT · GROQ API",
    url: "https://www.npmjs.com/package/docwizard",
    noPreview: true,
    chromeLabel: { en: "PUBLISHED ON NPM", es: "PUBLICADO EN NPM" },
    diagram: <DocwizardTerminal />,
    desc: {
      en: "Open-source CLI that turns a codebase into a user-friendly guide. It analyzes the project structure and generates documentation aimed at people who need to use the software, not read its source code.",
      es: "CLI open source que convierte un código fuente en una guía entendible. Analiza la estructura del proyecto y genera documentación pensada para quien necesita usar el software, no leer su código.",
    },
  },
  {
    num: "04",
    name: "COBBLE LABS",
    stack: ["React", "Next.js", "TypeScript", "Tailwind CSS", "OAuth", "Cloudflare", "GitHub Actions", "Vitest", "Git / GitHub"],
    tags: "FRONTEND / NEXT.JS · REACT · TYPESCRIPT · TAILWIND",
    url: "https://cobble-lab.com",
    video: "cobble",
    desc: {
      en: "Community tool for a Cobblemon server, combining a Pokédex, team builder and type analysis in one place. Built and deployed independently as a fast, fully static web application.",
      es: "Herramienta para la comunidad de un servidor de Cobblemon que reúne Pokédex, armador de equipos y análisis de tipos en un solo lugar. Construida y desplegada por mi cuenta como una aplicación web totalmente estática y rápida.",
    },
  },
  {
    num: "05",
    name: "PYPMEDIACR",
    stack: ["React", "TypeScript", "Vite", "GSAP", "Leaflet", "Vercel", "Git / GitHub"],
    tags: "FRONTEND / REACT · TYPESCRIPT",
    url: "https://pypmedia.vercel.app/",
    video: "pyp",
    desc: {
      en: "Website for a Costa Rican digital-signage company. Instead of describing the screens, it lets visitors use one: take a ticket and hear it called, change a price on three screens at once, or pick up a pair of glasses and see them on display. Designed and built on my own.",
      es: "Sitio de una empresa costarricense de cartelería digital. En vez de describir las pantallas, deja usar una: sacar una ficha y oír que la llaman, cambiar un precio en tres pantallas a la vez o tocar unos lentes y verlos en pantalla. Diseñado y construido por mi cuenta.",
    },
  },
];

// La vista previa renderiza el sitio real a resolución desktop
// y se escala para caber en la card (misma proporción 16:10)
const PREVIEW_W = 1440;
const PREVIEW_H = 900;
const LENS_SIZE = 180;
const TOUCH = window.matchMedia("(hover: none)").matches;

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// El video se baja y corre solo mientras la card está en pantalla
function PreviewVideo({ name }: { name: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return el.pause();
      el.poster = `/projects/${name}.webp`;
      // En ahorro de batería el navegador rechaza el play: queda la portada
      if (!REDUCED) el.play().catch(() => {});
    });
    io.observe(el);
    return () => io.disconnect();
  }, [name]);

  return (
    <video
      ref={ref}
      src={`/projects/${name}.mp4`}
      width={PREVIEW_W}
      height={PREVIEW_H}
      className={styles.shot}
      preload="none"
      muted
      loop
      playsInline
      aria-hidden="true"
      tabIndex={-1}
    />
  );
}

function ProjectCard({ project, lang }: { project: Project; lang: Lang }) {
  const vpRef = useRef<HTMLDivElement>(null);
  const [moved, setLens] = useState<{ x: number; y: number } | null>(null);
  const [vp, setVp] = useState({ w: 0, h: 0 });

  // Medir el viewport de la card (escala del iframe y clip del lente)
  useEffect(() => {
    const el = vpRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setVp({ w: el.clientWidth, h: el.clientHeight }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Las previews quedan siempre en blanco y negro: cada sitio trae su propia
  // paleta y colorearlas rompe la unidad de la sección. El color real aparece
  // solo bajo el lente: sigue al mouse, y en el teléfono se arrastra con el dedo.
  const hasPreview = !project.noPreview;

  const onPointer = (e: PointerEvent) => {
    // Sin preview no hay nada que revelar — el lente solo estorbaría
    if (!hasPreview) return;
    const rect = vpRef.current?.getBoundingClientRect();
    if (!rect) return;
    setLens({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const chromeText = project.chromeLabel
    ? project.chromeLabel[lang]
    : new URL(project.url).hostname.replace(/^www\./, "");
  const scale = vp.w / PREVIEW_W;
  const lensSize = Math.min(LENS_SIZE, vp.h * 0.6);
  const R = lensSize / 2;
  // Sin hover nadie descubriría el lente: en táctil arranca puesto
  const lens = moved ?? (TOUCH && hasPreview && vp.w > 0 ? { x: vp.w * 0.7, y: vp.h * 0.45 } : null);

  // Capa B/N con agujero circular en el mouse: rectángulo horario +
  // círculo antihorario = hueco (fill-rule nonzero). En el hueco se ve
  // el contenido con sus colores reales.
  const bwClip = lens
    ? `path("M0 0H${vp.w}V${vp.h}H0Z M${(lens.x - R).toFixed(1)} ${lens.y.toFixed(1)}a${R} ${R} 0 1 0 ${lensSize} 0a${R} ${R} 0 1 0 -${lensSize} 0Z")`
    : undefined;

  return (
    <a
      href={project.url}
      target="_blank"
      rel="noreferrer"
      className={styles.card}
      aria-label={
        lang === "es"
          ? `${project.name}: abrir proyecto en una pestaña nueva`
          : `${project.name}: open project in a new tab`
      }
      onPointerLeave={(e) => e.pointerType === "mouse" && setLens(null)}
    >
      {/* Barra estilo navegador — integra la preview al lenguaje del sitio */}
      <div className={styles.chrome} aria-hidden="true">
        <span className={styles.chromeDots}>
          <span />
          <span />
          <span />
        </span>
        <span className={styles.chromeUrl}>{chromeText}</span>
        {/* El punto verde solo si de verdad se está embebiendo el sitio */}
        {hasPreview && !project.video && (
          <span className={styles.chromeLive}>
            <span className={styles.liveDot} />
            {lang === "es" ? "EN LÍNEA" : "LIVE"}
          </span>
        )}
      </div>

      <div className={styles.viewport} ref={vpRef} onPointerDown={onPointer} onPointerMove={onPointer}>
        {/* Fondo tipográfico — visible mientras carga el iframe, y estado
            definitivo de los proyectos que no son un sitio web */}
        <div className={styles.placeholder} aria-hidden={!project.diagram}>
          {project.diagram ?? <span className={styles.phName}>{project.name}</span>}
          <span className={styles.phTags}>{project.tags}</span>
        </div>

        {hasPreview &&
          (project.video ? (
            <PreviewVideo name={project.video} />
          ) : (
            scale > 0 && (
              <iframe
                src={project.url}
                title={`${project.name} preview`}
                className={styles.frame}
                style={{
                  width: PREVIEW_W,
                  height: PREVIEW_H,
                  transform: `scale(${scale})`,
                }}
                loading="lazy"
                tabIndex={-1}
                aria-hidden="true"
                sandbox="allow-scripts allow-same-origin"
              />
            )
          ))}

        {/* Capa blanco y negro — el agujero del clip muestra el color real */}
        {hasPreview && (
          <span
            className={styles.bw}
            aria-hidden="true"
            style={{ clipPath: bwClip }}
          />
        )}

        {/* Aro del lente */}
        {lens && (
          <span
            className={styles.lensRing}
            aria-hidden="true"
            style={{ left: lens.x - R, top: lens.y - R, width: lensSize, height: lensSize }}
          />
        )}

        <span className={styles.cardArrow} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M7 17L17 7M17 7H8M17 7V16" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
      </div>
    </a>
  );
}

// Portada de los proyectos: queda fija y ellos le pasan por encima
export function WorkIntro() {
  const { t } = useLang();

  return (
    <section className={styles.head} id="work">
      <h2 className={styles.label}>{t.work.label}</h2>
      <nav className={styles.index} aria-label={t.work.indexLabel}>
        {projects.map((p) => (
          <a key={p.num} href={`#project-${p.num}`} className={styles.indexItem}>
            <span className={styles.indexName}>{p.name}</span>
            <span className={styles.indexTag}>{p.tags.split(" / ")[0]}</span>
          </a>
        ))}
      </nav>
    </section>
  );
}

export default function FeaturedWork() {
  const { t, lang } = useLang();

  return (
    <section className={styles.work} id="projects" aria-label={t.work.label}>
      {projects.map((p, i) => (
        <article
          key={p.num}
          id={`project-${p.num}`}
          className={styles.project}
          style={{ "--i": i } as CSSProperties}
        >
          {/* Bookmark — queda fijado arriba cuando el siguiente proyecto lo cubre */}
          <div className={styles.bookmark}>
            <span className={styles.bookmarkName}>{p.name}</span>
          </div>

          <div className={styles.projectBody}>
            <div className={styles.info}>
              <h3 className={styles.name}>{p.name}</h3>
              <p className={styles.desc}>{p.desc[lang]}</p>
              <span className={styles.tags}>{p.tags}</span>
            </div>
            <ProjectCard project={p} lang={lang} />
          </div>
        </article>
      ))}

      {/* Colchón para el último proyecto: sticky no se desplaza fuera de su
          contenedor, así que sin esto el último no llega a su escalón y sube
          hasta el tope tapando el bookmark del primero */}
      <div className={styles.tail} aria-hidden="true" />
    </section>
  );
}
