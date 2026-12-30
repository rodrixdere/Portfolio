import { useEffect, useRef, type RefObject } from 'react'
import { bindBuffer, createProgram, getContext } from './points'

interface Particle {
  ox: number
  oy: number
  x: number
  y: number
  vx: number
  vy: number
  r: number
  alpha: number
  rgb: number[]
  // Solo en 'mark': dónde descansa mientras el logo está escondido
  lx: number
  ly: number
}

const REPEL_RADIUS = 120
const REPEL_FORCE = 10
const SPRING = 0.06
const FRICTION = 0.78
// En vertical las manos van en diagonal: así entran las dos y se ven grandes
const HANDS_TILT = 0.5
const STEP_MS = 1000 / 60
// Siempre al doble: en monitores comunes los puntos chicos salen redondos y no como píxeles
const DPR = 2

const VERTEX = `
attribute vec3 a_dot; // x, y y diámetro
attribute vec4 a_color;
uniform vec2 u_size;
uniform float u_dpr;
varying vec4 v_color;
void main() {
  v_color = a_color;
  gl_Position = vec4(a_dot.xy / u_size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  gl_PointSize = a_dot.z * u_dpr;
}`

// 'mark' es el logo escondido: no se ve nada hasta que `open` lo arma
export type Shape = 'hands' | 'sun' | 'nika' | 'stars' | 'mark'

type Target = Pick<Particle, 'ox' | 'oy' | 'r' | 'alpha' | 'rgb'>

function loadImage(src: string) {
  const img = new Image()
  img.src = src
  return img.decode().then(() => img)
}

function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

interface Props {
  shape?: Shape
  open?: boolean
  // Sobre fondo claro: lo blanco del logo se dibuja en negro
  ink?: boolean
  // Color del sol; sin él es blanco
  tint?: readonly number[] | null
  // En vertical la figura cuelga justo debajo de este elemento
  below?: RefObject<HTMLElement>
  /** Desde qué parte del ancho arrancan las manos en horizontal, para no pisar el título */
  from?: number
  // y se deshace antes de llegar a este
  above?: RefObject<HTMLElement>
}

export default function ParticleCanvas({ shape = 'hands', open = true, ink = false, tint = null, below, above, from = 0.44 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shapeRef = useRef(shape)
  const openRef = useRef(open)
  const spread = useRef(open ? 1 : 0)
  const morph = useRef<() => void>()
  const redraw = useRef<() => void>()
  const mouse = useRef({ x: -9999, y: -9999 })
  const particles = useRef<Particle[]>([])
  const rafRef = useRef<number>(0)
  const isVisible = useRef(true)

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas && getContext(canvas)
    if (!canvas || !gl) return
    let program: WebGLProgram
    let buffer: WebGLBuffer | null = null
    let data = new Float32Array(0)
    let alive = true
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    function setSize() {
      canvas!.width = canvas!.clientWidth * DPR
      canvas!.height = canvas!.clientHeight * DPR
      gl!.viewport(0, 0, canvas!.width, canvas!.height)
    }

    // Achica la imagen hasta que cada píxel es una partícula, con su color
    async function sampleImage(name: Shape) {
      const img = await loadImage(`/figures/${name}.webp`)
      const W = canvas!.clientWidth
      const H = canvas!.clientHeight
      const portrait = H > W

      let cell = Math.max(3, Math.sqrt((W * H) / 42000))
      let left = 0
      let top = 0
      let w = W
      let h = H
      let discX = 0
      let discY = 0
      let discR = 0
      // Donde termina el título, en el alto del lienzo
      const title = portrait && below?.current?.lastElementChild
      const under = title ? title.getBoundingClientRect().bottom - canvas!.getBoundingClientRect().top : 0
      if (name === 'hands') {
        // En horizontal ocupan lo que deja libre el nombre
        cell = portrait ? Math.max(1.9, W / 200) : Math.max(2.2, W / 620)
      } else if (name === 'sun') {
        w = h = portrait ? Math.min(W * 0.96, 640) : Math.min(W * 0.5, H * 0.98)
        cell = w / 210
        left = (portrait ? W * 0.5 : W * 0.615) - w / 2
        top = (H - h) / 2
        if (under) top = under + h * 0.02
      } else if (name === 'nika') {
        // El disco, con Luffy adentro, cae en el hueco libre: mide 0.44 del ancho de la imagen
        const disc = portrait ? W * 0.78 : Math.min(H * 0.58, W * 0.36)
        w = disc / 0.44
        h = (w * img.naturalHeight) / img.naturalWidth
        left = W * (portrait ? 0.5 : 0.645) - w * 0.5
        top = (portrait ? under + W * 0.5 : H * 0.5) - h * 0.495
        cell = Math.max(2.6, disc / 170)
      } else if (name === 'mark') {
        h = H / 2
        w = (h * img.naturalWidth) / img.naturalHeight
        cell = Math.max(1.8, h / 72)
        left = (W - w) / 2
        top = (H - h) / 2
      }

      const cols = Math.ceil((name === 'nika' ? W : w) / cell)
      const rows = Math.ceil((name === 'nika' ? H : h) / cell)
      const off = document.createElement('canvas')
      off.width = cols
      off.height = rows
      const oc = off.getContext('2d', { willReadFrequently: true })!
      oc.imageSmoothingQuality = 'high'
      if (name === 'stars') {
        // El fondo es vertical: en pantallas anchas se repite espejado para no agrandarlo
        const tiles = Math.ceil(W / 800)
        const tw = cols / tiles
        const th = Math.max(rows, (tw * img.naturalHeight) / img.naturalWidth)
        for (let i = 0; i < tiles; i++) {
          oc.setTransform(i % 2 ? -1 : 1, 0, 0, 1, i % 2 ? (i + 1) * tw : i * tw, 0)
          oc.drawImage(img, 0, 0, tw, th)
        }
      } else if (name === 'hands') {
        const aspect = img.naturalHeight / img.naturalWidth
        if (portrait) {
          const span = W * 1.12 / cell
          oc.translate(cols / 2, (under + span * cell * 0.36) / cell)
          oc.rotate(HANDS_TILT)
          oc.drawImage(img, -span / 2, (-span * aspect) / 2, span, span * aspect)
        } else {
          oc.drawImage(img, cols * from, rows * 0.36 - (cols * (1 - from) * aspect) / 2, cols * (1 - from), cols * (1 - from) * aspect)
        }
      } else if (name === 'nika') {
        oc.drawImage(img, left / cell, top / cell, w / cell, h / cell)
        discX = left + w * 0.5
        discY = top + h * 0.495
        discR = w * 0.22
        left = top = 0
      } else {
        oc.drawImage(img, 0, 0, cols, rows)
      }
      const data = oc.getImageData(0, 0, cols, rows).data

      // En vertical el fondo se va quedando sin puntos en vez de cortarse contra el texto
      const floor = portrait && above?.current
        ? above.current.getBoundingClientRect().top - canvas!.getBoundingClientRect().top : Infinity

      const targets: Target[] = []
      const jitter = cell * (name === 'mark' ? 0.6 : name === 'nika' ? 1.3 : 0.9)
      for (let i = 0; i < cols * rows; i++) {
        const [red, green, blue, a] = data.subarray(i * 4, i * 4 + 4)
        if ((a < 110 && name !== 'nika') || ((name === 'stars' || name === 'mark') && red < 90)) continue
        const light = (red * 0.3 + green * 0.59 + blue * 0.11) / 255
        if (name === 'hands' && (light < 0.06 || Math.random() > 1.5 * light ** 1.3)) continue
        const away = Math.hypot((i % cols) * cell - discX, Math.floor(i / cols) * cell - discY) / discR
        const disc = name === 'nika' && blue > 190 && away < 1.02
        if (name === 'nika') {
          // El disco es una nube de puntos; lo de afuera, polvo que se apaga al alejarse
          const chance = disc ? 0.8 : away < 0.98 ? 0 : 0.014 + 0.3 / away ** 5
          if (Math.random() > chance) continue
        }
        const cx = i % cols
        const cy = Math.floor(i / cols)
        if (name !== 'sun' && Math.random() > (floor - top - cy * cell) / 130) continue
        // El cuerpo del sol va ralo y apagado para que manden los trazos
        const body = name === 'sun' && red < 170
        if (body && Math.random() < 0.86) continue
        targets.push({
          ox: left + (cx + 0.5) * cell + (Math.random() - 0.5) * jitter,
          oy: top + (cy + 0.5) * cell + (Math.random() - 0.5) * jitter,
          // Tamaños distintos: iguales y en fila se ven como píxeles
          r: cell * ((name === 'mark' ? 0.4 : 0.28) + Math.random() ** 2 * (name === 'nika' && !disc ? 0.6 : 0.4)),
          alpha: body ? 0.45 : name === 'hands' ? 0.4 + light * 0.6 : 1,
          rgb: name === 'nika' ? (disc ? [255, 255, 255] : [26, 109, 255])
            : name === 'sun' ? [...(tint ?? [255, 255, 255])]
            : name === 'hands' ? [255, 255, 255]
            : ink && green > 90 ? [0, 0, 0] : [red, green, blue],
        })
      }
      return shuffle(targets)
    }

    async function build(burst: boolean) {
      const name = shapeRef.current
      const targets = await sampleImage(name).catch(() => [])
      // Otro toque o un desmontaje pudo llegar mientras cargaba la imagen
      if (!alive || name !== shapeRef.current || !targets.length) return

      const W = canvas!.clientWidth
      const H = canvas!.clientHeight
      const old = particles.current
      particles.current = targets.map((t, i) => {
        const from = old.length ? old[i % old.length] : null
        const kick = burst ? 45 : 0
        const lx = Math.random() * W
        const ly = Math.random() * H
        return {
          ...t,
          lx,
          ly,
          x: reduceMotion ? t.ox : name === 'mark' ? lx : from ? from.x : t.ox + (Math.random() - 0.5) * W * 0.6,
          y: reduceMotion ? t.oy : name === 'mark' ? ly : from ? from.y : t.oy + (Math.random() - 0.5) * H * 0.6,
          vx: (Math.random() - 0.5) * kick,
          vy: (Math.random() - 0.5) * kick,
        }
      })

      data = new Float32Array(particles.current.length * 7)
      particles.current.forEach((p, i) => data.set([...p.rgb.map((c) => c / 255), p.alpha], i * 7 + 3))
      draw()
    }

    function init() {
      program = createProgram(gl!, VERTEX)
      buffer = gl!.createBuffer()
    }

    function draw() {
      const pts = particles.current
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const r = p.r * spread.current
        data[i * 7] = p.x
        data[i * 7 + 1] = p.y
        data[i * 7 + 2] = r * 2
      }
      bindBuffer(gl!, program, buffer, [['a_dot', 3], ['a_color', 4]])
      gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.DYNAMIC_DRAW)
      gl!.uniform2f(gl!.getUniformLocation(program, 'u_size'), canvas!.clientWidth, canvas!.clientHeight)
      gl!.uniform1f(gl!.getUniformLocation(program, 'u_dpr'), DPR)
      gl!.clear(gl!.COLOR_BUFFER_BIT)
      // WebGL dibuja un píxel aunque el tamaño sea cero: escondido no se dibuja nada
      if (spread.current > 0.02) gl!.drawArrays(gl!.POINTS, 0, pts.length)
    }

    // Avanza la física un paso y dice si algo se movió
    let ticks = 0
    function step() {
      ticks++
      const drifts = shapeRef.current === 'nika' || shapeRef.current === 'hands'
      const pts = particles.current
      const mx = mouse.current.x
      const my = mouse.current.y
      const isOpen = openRef.current
      const repels = shapeRef.current !== 'mark'
      const gap = (isOpen ? 1 : 0) - spread.current
      let moving = Math.abs(gap) > 0.01
      spread.current += gap * 0.08

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const dx = mx - p.x
        const dy = my - p.y
        const dist = Math.sqrt(dx * dx + dy * dy)

        if (repels && dist < REPEL_RADIUS && dist > 0) {
          const force = ((REPEL_RADIUS - dist) / REPEL_RADIUS) * REPEL_FORCE
          p.vx -= (dx / dist) * force
          p.vy -= (dy / dist) * force
        }

        p.vx += ((isOpen ? p.ox : p.lx) - p.x) * SPRING
        p.vy += ((isOpen ? p.oy : p.ly) - p.y) * SPRING
        // El polvo flota: cada punto da vueltas chicas a su ritmo
        if (drifts) {
          p.vx += Math.cos(ticks * 0.018 + p.lx) * 0.07
          p.vy += Math.sin(ticks * 0.015 + p.ly) * 0.07
        }
        p.vx *= FRICTION
        p.vy *= FRICTION
        p.x += p.vx
        p.y += p.vy
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.02) moving = true
      }
      return moving
    }

    // Pasos a ritmo fijo: tarda lo mismo en formarse en una pantalla de 60 o 144 Hz
    // y en un equipo lento. Quieta, no se redibuja.
    let last = 0
    let pending = 0
    function animate(now = 0) {
      rafRef.current = requestAnimationFrame(animate)
      pending = Math.min(pending + now - last, STEP_MS * 4)
      last = now
      if (!isVisible.current) return

      let moving = false
      for (; pending >= STEP_MS; pending -= STEP_MS) moving = step() || moving
      if (moving) draw()
    }

    const onPointer = (e: PointerEvent) => {
      const rect = canvas!.getBoundingClientRect()
      mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    }

    // Al levantar el dedo no queda un puntero: las partículas vuelven a su lugar
    const onRelease = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') mouse.current = { x: -9999, y: -9999 }
    }

    // Fuera de pantalla no se dibuja: en el teléfono es batería
    const io = new IntersectionObserver(([entry]) => {
      isVisible.current = entry.isIntersecting
    })
    io.observe(canvas)

    let resizeTimer: ReturnType<typeof setTimeout>
    let size = `${canvas.clientWidth}x${canvas.clientHeight}`
    const ro = new ResizeObserver(() => {
      const next = `${canvas.clientWidth}x${canvas.clientHeight}`
      if (next === size) return
      size = next
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        setSize()
        build(false)
      }, 200)
    })
    ro.observe(canvas)

    // El teléfono puede quitarle la placa de video a una pestaña en segundo plano
    const onLost = (e: Event) => e.preventDefault()
    const onRestored = () => {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      init()
      setSize()
      draw()
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)

    init()
    setSize()
    build(false)
    morph.current = () => build(true)
    redraw.current = () => {
      if (!reduceMotion) return
      spread.current = openRef.current ? 1 : 0
      draw()
    }
    if (!reduceMotion) {
      animate()
      window.addEventListener('pointermove', onPointer)
      window.addEventListener('pointerdown', onPointer)
      window.addEventListener('pointerup', onRelease)
      window.addEventListener('pointercancel', onRelease)
    }

    return () => {
      alive = false
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(rafRef.current)
      clearTimeout(resizeTimer)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('pointerup', onRelease)
      window.removeEventListener('pointercancel', onRelease)
    }
  }, [below, from, ink, tint])

  useEffect(() => {
    if (shapeRef.current === shape) return
    shapeRef.current = shape
    morph.current?.()
  }, [shape])

  useEffect(() => {
    openRef.current = open
    redraw.current?.()
  }, [open])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
      }}
    />
  )
}
