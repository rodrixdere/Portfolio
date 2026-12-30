import { useEffect, useRef } from 'react'
import { bindBuffer, createProgram, dprFor, getContext, MIN_FRAME } from './points'

// Dos dibujos hechos con los mismos puntos: cada tanto uno se deshace y arma el otro.
// En las imágenes, rojo es la luz, verde lo que va en color y azul lo que flota
// `tall` es el encuadre en vertical: ancho del dibujo en anchos de pantalla, centro y altura (1 es al pie)
type Drawing = { src: string; tallSrc?: string; focus: number; align: 'top' | 'bottom'; tall: [zoom: number, focus: number, y: number] }
const SCENES = {
  joker: {
    color: [232, 17, 45],
    drawings: [
      { src: '/figures/tokyo.webp', tallSrc: '/figures/tokyo-tall.webp', focus: 0.62, align: 'bottom', tall: [1.12, 0.5, 0.5] },
      { src: '/figures/metro.webp', focus: 0.54, align: 'top', tall: [2, 0.54, 0] },
    ],
  },
  soul: {
    color: [255, 200, 30],
    drawings: [
      { src: '/figures/academy.webp', focus: 0.575, align: 'bottom', tall: [1.38, 0.645, 1] },
      { src: '/figures/adolla.webp', focus: 0.52, align: 'bottom', tall: [2.3, 0.52, -1.6] },
    ],
  },
} satisfies Record<string, { color: number[]; drawings: Drawing[] }>

const HOLD = 6
const CHANGE = 1.5
// Lo que el lienzo sobresale arriba y abajo de su cuadro, en altos del cuadro
const SPILL = 0.3
// Las imágenes traen ese margen de más: 0.35 de su alto por lado
const PAD = 0.35
// Un punto por celda como máximo, en px. En teléfono van más juntos para que el dibujo se lea
const cellFor = (W: number) => (W < 700 ? 2 : 3)

const VERTEX = `
attribute vec4 a_from; // x, y en px, luz y color
attribute vec4 a_to;
attribute vec4 a_part; // cuánto flota en cada dibujo, y dos números al azar
uniform vec2 u_size;
uniform vec3 u_color;
uniform vec4 u_mouse; // x, y, fuerza y corrimiento de cámara
uniform float u_time;
uniform float u_mix;
uniform float u_enter;
uniform float u_soul;
uniform float u_dot;
varying vec4 v_color;

vec3 city(vec4 d, float r) {
  float blink = 0.35 + 0.65 * step(0.0, sin(u_time * 2.4 + floor(d.x / 60.0) * 1.7));
  float lit = step(0.12, fract(r * 9.7 + floor(u_time * 0.25 + r * 30.0) * 0.377));
  float near = d.y / u_size.y;
  return vec3(d.x - u_mouse.w * (near - 0.2) * 34.0, d.y, d.z * mix(lit, blink, d.w));
}
vec3 metro(vec4 d, float r) {
  // El vagón se hamaca y las luces de la estación pasan por la ventana
  float beam = (d.x / u_size.x - fract(u_time * 0.2) * 1.9 + 0.45 + d.y / u_size.y * 0.12) / 0.13;
  float sway = sin(u_time * 1.5) * 3.0 + sin(u_time * 7.3) * 0.7;
  return vec3(d.x + sway * d.y / u_size.y - u_mouse.w * 8.0, d.y + sin(u_time * 9.0) * 0.5, d.z * mix(0.62 + 0.9 * exp(-beam * beam), 1.0, d.w));
}
vec3 academy(vec4 d, float floats, float r) {
  // 3 es la sangre; 2, la luna; 1, una nube; 0.5, el fuego de las antorchas
  float flame = step(0.25, floats) * step(floats, 0.75);
  floats = step(0.75, floats);
  float moon = step(1.5, a_part.x);
  vec2 p = d.xy;
  p.y += moon * sin(u_time * 0.9) * 6.0;
  // Algunas gotas se sueltan y caen
  float drop = step(2.5, a_part.x) * step(0.6, r) * fract(u_time * 0.35 + r * 9.0);
  p.y += drop * drop * 46.0;
  p.x += (floats - moon) * sin(u_time * 0.25 + d.y * 0.01) * 22.0;
  p.x -= u_mouse.w * mix(p.y / u_size.y * 22.0, -10.0, floats);
  p.y -= flame * fract(u_time * 0.9 + r) * 12.0;
  return vec3(p, d.z * (1.0 - flame * fract(u_time * 0.9 + r) * 0.8) * (1.0 - drop));
}
vec3 pillar(vec4 d, float floats, float r) {
  // Cada astilla tiembla por su lado
  float slice = floor(d.y / 9.0);
  vec2 p = d.xy;
  p.x += floats * (sin(u_time * 1.1 + slice * 2.1) * 7.0 + sin(u_time * 0.5 + slice) * 5.0);
  p.x += (1.0 - floats) * sin(u_time * 0.3 + r * 40.0) * 14.0;
  p.y -= (1.0 - floats) * sin(u_time * 0.2 + r * 70.0) * 9.0;
  p.x -= u_mouse.w * 14.0;
  return vec3(p, d.z);
}

void main() {
  float r = a_part.z;
  float s = a_part.w;
  vec3 a = u_soul > 0.5 ? academy(a_from, a_part.x, r) : city(a_from, r);
  vec3 b = u_soul > 0.5 ? pillar(a_to, a_part.y, r) : metro(a_to, r);

  // El metro barre de derecha a izquierda; la academia se deshace desde la punta
  float late = u_soul > 0.5 ? a_from.y / u_size.y : 1.0 - a_from.x / u_size.x;
  float m = clamp(u_mix * 1.7 - clamp(late, 0.0, 1.0) * 0.55 - r * 0.15, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  float loose = 4.0 * m * (1.0 - m);
  vec2 p = mix(a.xy, b.xy, m);
  p += loose * (u_soul > 0.5
    ? vec2(sin(s * 40.0 + p.y * 0.012) * 90.0, -60.0 - 130.0 * r)
    : vec2(-u_size.x * (0.1 + 0.3 * r), (s - 0.5) * 26.0));

  // Al llegar a la vista los puntos vienen de todos lados
  float e = 1.0 - clamp(u_enter * 1.5 - r * 0.5, 0.0, 1.0);
  p += e * e * vec2(r - 0.5, s - 0.7) * u_size * 0.9;

  vec2 away = p - u_mouse.xy;
  float far = length(away) + 0.001;
  float force = exp(-far * far / 9000.0) * u_mouse.z;
  // Los que comparten lugar se corren juntos, si no dejan rayas
  vec2 home = m < 0.5 ? a_from.xy : a_to.xy;
  p += away / far * force * (46.0 + 40.0 * fract(sin(dot(home, vec2(12.99, 78.23))) * 437.5));

  float light = mix(a.z, b.z, m);
  float arrived = step(0.5, m);
  float tint = mix(a_from.w, a_to.w, arrived);
  // En el Adolla las llamas son negras sobre fondo blanco
  float flame = u_soul * arrived * a_to.w;
  v_color = vec4(mix(vec3(1.0), u_color, tint) * (1.0 - flame), clamp(0.36 + light * 0.9, 0.0, 1.0) * smoothstep(0.0, 0.05, light) * (1.0 - e * e));
  float blood = u_soul * step(2.5, a_part.x) * (1.0 - arrived);
  v_color.rgb = mix(v_color.rgb, vec3(0.91, 0.07, 0.18), blood);
  gl_Position = vec4(p / u_size * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  gl_PointSize = u_dot * (1.5 + 2.0 * r * r + 1.1 * light + 0.3 * tint + 2.2 * flame);
}`

function pixels(cols: number, rows: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const off = document.createElement('canvas')
  off.width = cols
  off.height = rows
  const ctx = off.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  paint(ctx)
  return ctx.getImageData(0, 0, cols, rows).data
}

// La luna va aparte porque en el teléfono no entra donde la pone la imagen. En azul, la sangre
function sampleMoon(img: HTMLImageElement, x: number, y: number, r: number, cell: number) {
  const n = Math.round((r * 2) / cell)
  const data = pixels(n, n, (ctx) => ctx.drawImage(img, 0, 0, n, n))
  const dots: number[][] = []
  for (let i = 0; i < n * n; i++) {
    const light = data[i * 4] / 255
    const blood = data[i * 4 + 2] > 110
    if (light < 0.2 || (!blood && Math.random() > 0.15 + light)) continue
    dots.push([
      x - r + ((i % n) + 0.5 + (Math.random() - 0.5) * 0.8) * cell,
      y - r + (Math.floor(i / n) + 0.5 + (Math.random() - 0.5) * 0.9) * cell,
      light, data[i * 4 + 1] > 127 ? 1 : 0, blood ? 3 : 2,
    ])
  }
  return dots
}

// x, y, luz, color y flotación de cada punto; las zonas claras juntan más
function sample(img: HTMLImageElement, { focus, align, tall }: Drawing, W: number, H: number, moon?: HTMLImageElement) {
  const ratio = img.naturalHeight / img.naturalWidth / (1 + 2 * PAD)
  const upright = W < H
  const w = upright ? W * tall[0] : Math.max(W, H / ratio)
  const h = w * ratio
  const left = Math.min(0, Math.max(W - w, W / 2 - w * (upright ? tall[1] : focus)))
  const spill = H * SPILL
  const full = H + spill * 2
  const rest = upright ? (H - h) * tall[2] : align === 'top' && h > H ? 0 : H - h
  const top = spill + rest - h * PAD
  const cell = cellFor(W)
  const cols = Math.ceil(W / cell)
  const rows = Math.ceil(full / cell)
  const data = pixels(cols, rows, (ctx) => ctx.drawImage(img, left / cell, top / cell, w / cell, (h * (1 + 2 * PAD)) / cell))
  const dots: number[][] = []
  for (let i = 0; i < cols * rows; i++) {
    const light = data[i * 4] / 255
    const y = Math.floor(i / cols) / rows
    // Cerca del borde del lienzo quedan cada vez menos
    const thin = Math.min(1, Math.min(y, 1 - y) / 0.2)
    if (light < 0.03 || Math.random() > thin || Math.random() > 0.04 + light) continue
    dots.push([
      ((i % cols) + 0.5 + (Math.random() - 0.5) * 0.8) * cell,
      (Math.floor(i / cols) + 0.5 + (Math.random() - 0.5) * 0.9) * cell,
      light,
      data[i * 4 + 1] > 127 ? 1 : 0,
      Math.round((data[i * 4 + 2] / 255) * 2) / 2,
    ])
  }
  const most = W < 700 ? 18000 : 36000
  const keep = most / dots.length
  // Ordenados a grandes rasgos por x: al cambiar de dibujo nadie cruza toda la pantalla
  const sky = !moon ? []
    : upright ? sampleMoon(moon, W * 0.3, spill + H * 0.2, W * 0.16, cell)
    : sampleMoon(moon, left + w * 0.386, top + h * (PAD + 0.235), w * 0.052, cell)
  return dots
    .filter((dot) => dot[3] || Math.random() < keep)
    .concat(sky)
    .map((dot) => ({ dot, key: dot[0] + Math.random() * W * 0.2 }))
    .sort((a, b) => a.key - b.key)
    .map(({ dot }) => dot)
}

export default function Scene({ of }: { of: keyof typeof SCENES }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas && getContext(canvas)
    if (!canvas || !gl) return
    const { color, drawings } = SCENES[of]
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let program: WebGLProgram
    let buffer: WebGLBuffer | null = null
    let images: HTMLImageElement[] = []
    let count = 0
    let W = 0
    let full = 0
    let at: Record<string, WebGLUniformLocation | null> = {}
    let time = 0
    let enter = still ? 1 : 0
    let mix = 0
    let target = 0
    let held = 0
    let visible = false
    let raf = 0
    let last = 0
    const mouse = { x: -999, y: -999, force: 0, on: 0, pan: 0, to: 0 }

    function build() {
      W = canvas!.clientWidth
      full = canvas!.clientHeight
      canvas!.width = W * dprFor(W)
      canvas!.height = full * dprFor(W)
      gl!.viewport(0, 0, canvas!.width, canvas!.height)
      if (!images.length || !W || !full) return
      const [from, to] = drawings.map((drawing, i) => sample(images[i], drawing, W, full / (1 + 2 * SPILL), i ? undefined : images[2]))
      count = Math.max(from.length, to.length)
      const dots = new Float32Array(count * 12)
      // Las llamas negras van al final: tapan lo blanco
      let first = 0
      let end = count
      for (let i = 0; i < count; i++) {
        const a = from[Math.floor((i * from.length) / count)]
        const b = to[Math.floor((i * to.length) / count)]
        dots.set([a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3], a[4], b[4], Math.random(), Math.random()], (b[3] ? --end : first++) * 12)
      }
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer)
      gl!.bufferData(gl!.ARRAY_BUFFER, dots, gl!.STATIC_DRAW)
    }

    function init() {
      program = createProgram(gl!, VERTEX)
      buffer = gl!.createBuffer()
      at = Object.fromEntries(['size', 'color', 'mouse', 'time', 'mix', 'enter', 'soul', 'dot'].map((name) => [name, gl!.getUniformLocation(program, `u_${name}`)]))
      build()
    }

    function draw() {
      gl!.clear(gl!.COLOR_BUFFER_BIT)
      if (!count) return
      bindBuffer(gl!, program, buffer, [['a_from', 4], ['a_to', 4], ['a_part', 4]])
      gl!.uniform2f(at.size, W, full)
      gl!.uniform3f(at.color, color[0] / 255, color[1] / 255, color[2] / 255)
      gl!.uniform4f(at.mouse, mouse.x, mouse.y, mouse.force, mouse.pan)
      gl!.uniform1f(at.time, time)
      gl!.uniform1f(at.mix, mix)
      gl!.uniform1f(at.enter, enter)
      gl!.uniform1f(at.dot, (dprFor(W) * cellFor(W)) / 3.1)
      gl!.uniform1f(at.soul, of === 'soul' ? 1 : 0)
      gl!.drawArrays(gl!.POINTS, 0, count)
    }

    function animate(now = 0) {
      raf = requestAnimationFrame(animate)
      if (now - last < MIN_FRAME) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visible || !count) return
      time += dt
      enter = Math.min(1, enter + dt / 1.1)
      const step = dt / CHANGE
      mix = target > mix ? Math.min(target, mix + step) : Math.max(target, mix - step)
      held = mix === target && enter === 1 ? held + dt : 0
      if (held > HOLD) target = 1 - target
      const ease = 1 - Math.exp(-dt * 6)
      mouse.force += (mouse.on - mouse.force) * ease
      mouse.pan += (mouse.to - mouse.pan) * ease * 0.6
      draw()
    }

    // Solo el mouse aparta puntos: con el dedo se está scrolleando
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
      mouse.on = mouse.y > 0 && mouse.y < full ? 1 : 0
      mouse.to = (mouse.x / W - 0.5) * 2
    }
    // Un clic o un toque adelanta el cambio
    const onClick = () => { target = 1 - target }

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { threshold: 0.15 })
    io.observe(canvas)
    const ro = new ResizeObserver(() => {
      if (canvas.clientWidth === W && canvas.clientHeight === full) return
      build()
      draw()
    })
    ro.observe(canvas)

    // El teléfono puede quitarle la placa de video a una pestaña en segundo plano
    const onLost = (e: Event) => e.preventDefault()
    const onRestored = () => {
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      init()
      draw()
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)

    init()
    let gone = false
    const upright = canvas.clientWidth < 700
    const files = drawings.map(({ src, tallSrc }: Drawing) => (upright && tallSrc) || src)
    if (of === 'soul') files.push('/figures/moon.webp')
    Promise.all(files.map(async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      return img
    })).then((loaded) => {
      if (gone) return
      images = loaded
      build()
      draw()
    }, () => {})
    if (!still) {
      animate()
      window.addEventListener('pointermove', onMove)
      canvas.addEventListener('click', onClick)
    }

    return () => {
      gone = true
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      canvas.removeEventListener('click', onClick)
      window.removeEventListener('pointermove', onMove)
    }
  }, [of])

  return <canvas ref={canvasRef} aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%' }} />
}
