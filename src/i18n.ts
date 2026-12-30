import type { Secret } from './skins'

export type Lang = 'en' | 'es'

export interface Translations {
  meta: {
    title: string
    description: string
  }
  nav: {
    logo: string
    about: string
    work: string
    contact: string
  }
  hero: {
    title: string
    desc: string
    logs: string
    cv: string
    available: string
    localTime: string
  }
  about: {
    hi: string
    there: string
    p1: string
    p2: string
    p3: string
    pillars: { big: string; label: string }[]
  }
  toolkit: { label: string; pick: string; view: string }
  hunt: { label: string; to: string; lines: string[]; sign: string; reply: string; close: string }
  skins: { intro: string; introTouch: string; back: string; hints: Record<Secret, string> }
  work: { label: string; educationLabel: string; indexLabel: string }
  contact: {
    heading: string
    cv: string
    nameLabel: string
    emailLabel: string
    messageLabel: string
    namePlaceholder: string
    emailPlaceholder: string
    messagePlaceholder: string
    send: string
    sending: string
    success: string
    victory: string
    error: string
    tryAgain: string
    phone: string,
    errorName: string
    errorEmail: string
    errorEmailInvalid: string
    errorMessage: string
  }
}

export const translations: Record<Lang, Translations> = {
  en: {
    meta: {
      title: 'Rodrigo Horvilleur | Full-Stack Software Engineer',
      description:
        'Full-Stack Software Engineer based in Costa Rica. I build web applications end to end and operate them in production with React, Next.js, Node.js, Python/FastAPI, PostgreSQL and Docker.',
    },
    nav: {
      logo: 'RODRIGO HORVILLEUR',
      about: 'ABOUT',
      work: 'FEATURED WORK',
      contact: 'CONTACT',
    },
    hero: {
      title: 'Full-Stack Software Engineer',
      desc: 'I build complete web applications and then operate them in production, including the Linux infrastructure underneath. Node.js, Python/FastAPI, React, Next.js, PostgreSQL, Docker. Based in Costa Rica.',
      logs: 'PROJECT LOGS →',
      cv: '↓ DOWNLOAD CV',
      available: 'OPEN TO FULL-TIME SOFTWARE ENGINEER ROLES',
      localTime: 'LOCAL TIME',
    },
    about: {
      hi: 'ABOUT',
      there: 'ME',
      p1: 'I love putting together stories, details and experiences. I am a full-stack software engineer: I build systems, websites and applications from scratch, and I have fun along the way hiding details that almost nobody will notice, but that I know are there.',
      p2: 'I work close to the people who will use what I build. Before writing any code I make sure I understand what they need, because solving a problem is not enough for me: I want to understand it.',
      p3: 'In my free time I dive into RPGs, shooters and sandbox games, sometimes to learn from their worlds and sometimes to build my own. You will also find me reading about new technologies and learning about whatever sparks my curiosity.',
      pillars: [
        { big: 'END-TO-END', label: 'From requirements to production' },
        { big: 'IN PRODUCTION', label: 'Deployed and maintained by me' },
        { big: 'TEAM-READY', label: 'Agile, Scrum and code reviews' },
      ],
    },
    toolkit: { label: 'TOOLKIT', pick: 'Pick a project to see what I used', view: 'VIEW PROJECT →' },
    hunt: {
      label: 'Hidden Phantom Thieves logo',
      to: 'To whoever is hiring',
      lines: ['You have an open position and a closed heart.', 'For that sin, I will steal your heart today.', 'You will confess, in your own words, that you want to hire me.'],
      sign: 'Rodrigo Horvilleur',
      reply: 'Reply',
      close: 'Close',
    },
    skins: {
      intro: 'This page hides three more faces. Each riddle is one word. Type it here, or anywhere.',
      introTouch: 'This page hides three more faces. Each riddle is one word.',
      back: 'Back to the original',
      hints: {
        joker: 'I warn you before I steal, and what I take was beating. Look for me in a deck of cards.',
        soul: 'The sun laughs, the moon bleeds, and a good weapon feeds on this.',
        luffy: 'I have no wish to rule the sea, only to be the freest on it. When I laugh, my heart sounds like drums.',
      },
    },
    work: {
      label: 'FEATURED WORK',
      educationLabel: 'EDUCATION & CERTIFICATION',
      indexLabel: 'Project index',
    },
    contact: {
      heading: "LET'S TALK",
      cv: 'DOWNLOAD CV',
      nameLabel: 'NAME',
      emailLabel: 'EMAIL',
      messageLabel: 'MESSAGE',
      namePlaceholder: 'Your Name',
      emailPlaceholder: 'Your Email',
      messagePlaceholder: 'Tell me about the role or write to me directly',
      send: 'SEND MESSAGE',
      sending: 'SENDING...',
      success: 'MESSAGE SENT ✓',
      victory: 'MESSAGE SENT',
      error: 'ERROR · TRY AGAIN',
      tryAgain: 'Try again',
      phone: 'PHONE',
      errorName: 'Name is required',
      errorEmail: 'Email is required',
      errorEmailInvalid: 'Enter a valid email',
      errorMessage: 'Message is required',
    },
  },
  es: {
    meta: {
      title: 'Rodrigo Horvilleur | Ingeniero de Software Full-Stack',
      description:
        'Ingeniero de Software Full-Stack en Costa Rica. Construyo aplicaciones web de extremo a extremo y las opero en producción con React, Next.js, Node.js, Python/FastAPI, PostgreSQL y Docker.',
    },
    nav: {
      logo: 'RODRIGO HORVILLEUR',
      about: 'SOBRE MÍ',
      work: 'PROYECTOS',
      contact: 'CONTACTO',
    },
    hero: {
      title: 'Ingeniero de Software Full-Stack',
      desc: 'Construyo aplicaciones web completas y después las opero en producción, incluida la infraestructura Linux por debajo. Node.js, Python/FastAPI, React, Next.js, PostgreSQL, Docker. Trabajo desde Costa Rica.',
      logs: 'VER PROYECTOS →',
      cv: '↓ DESCARGAR CV',
      available: 'DISPONIBLE PARA PUESTOS DE INGENIERO DE SOFTWARE',
      localTime: 'HORA LOCAL',
    },
    about: {
      hi: 'SOBRE',
      there: 'MÍ',
      p1: 'Me gusta armar historias, cuidar los detalles y crear experiencias. Soy ingeniero de software full-stack: construyo sistemas, páginas web y aplicaciones desde cero, y me divierto en el proceso escondiendo detalles que casi nadie va a notar, pero que yo sé que están ahí.',
      p2: 'Trabajo cerca de quienes van a usar lo que construyo. Antes de escribir código me aseguro de entender qué necesitan, porque no me basta con resolver un problema: quiero entenderlo.',
      p3: 'En mi tiempo libre me sumerjo en juegos RPG, FPS y sandbox, a veces para aprender de sus mundos y a veces para crear el mío. También me encontrarás leyendo sobre tecnologías nuevas y aprendiendo de cualquier tema que me dé curiosidad.',
      pillars: [
        { big: 'END-TO-END', label: 'De requisitos a producción' },
        { big: 'EN PRODUCCIÓN', label: 'Desplegadas y mantenidas por mí' },
        { big: 'TRABAJO EN EQUIPO', label: 'Agile, Scrum y code reviews' },
      ],
    },
    toolkit: { label: 'HERRAMIENTAS', pick: 'Elegí un proyecto y mirá qué usé', view: 'VER PROYECTO →' },
    hunt: {
      label: 'Logo escondido de los Phantom Thieves',
      to: 'A quien está contratando',
      lines: ['Tenés una vacante abierta y el corazón cerrado.', 'Por ese pecado, hoy voy a robarte el corazón.', 'Vas a confesar con tu propia boca que querés contratarme.'],
      sign: 'Rodrigo Horvilleur',
      reply: 'Responder',
      close: 'Cerrar',
    },
    skins: {
      intro: 'Esta página esconde tres caras más. Cada acertijo es una palabra. Escribila acá o en cualquier parte.',
      introTouch: 'Esta página esconde tres caras más. Cada acertijo es una palabra.',
      back: 'Volver al original',
      hints: {
        joker: 'Aviso antes de robar, y lo que me llevo latía. Buscame en una baraja.',
        soul: 'El sol se ríe, la luna sangra, y una buena arma se alimenta de esto.',
        luffy: 'No me interesa mandar en el mar, solo ser el más libre. Cuando me río, el corazón me suena a tambores.',
      },
    },
    work: {
      label: 'PROYECTOS',
      educationLabel: 'FORMACIÓN Y CERTIFICACIÓN',
      indexLabel: 'Índice de proyectos',
    },
    contact: {
      heading: 'HABLEMOS',
      cv: 'DESCARGAR CV',
      nameLabel: 'NOMBRE',
      emailLabel: 'CORREO',
      messageLabel: 'MENSAJE',
      namePlaceholder: 'Tu Nombre',
      emailPlaceholder: 'Tu Email',
      messagePlaceholder: 'Contame sobre el puesto o escribime directo',
      send: 'ENVIAR MENSAJE',
      sending: 'ENVIANDO...',
      success: 'MENSAJE ENVIADO ✓',
      victory: 'MENSAJE ENVIADO',
      error: 'ERROR · INTENTA DE NUEVO',
      tryAgain: 'Intentar de nuevo',
      phone: 'TELÉFONO',
      errorName: 'El nombre es requerido',
      errorEmail: 'El correo es requerido',
      errorEmailInvalid: 'Ingresa un correo válido',
      errorMessage: 'El mensaje es requerido',
    },
  },
}
