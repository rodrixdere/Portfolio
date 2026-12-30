import { useEffect, useRef } from 'react'
import { bindBuffer, createProgram, dprFor, getContext, MIN_FRAME } from './points'

// Oleaje: muchas olas de todos los tamaños que vienen hacia la orilla. Las largas van casi
// parejas y las cortas se abren en abanico. La unidad es la altura de la cámara sobre el agua
const GRAVITY = 1.7
const STEEP = 0.95
const COUNT = 20
const WAVES = Array.from({ length: COUNT }, (_, i) => {
  const at = i / (COUNT - 1)
  const chance = (n: number) => (Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1
  const length = 8.5 * 0.045 ** at * (1 + 0.12 * chance(1))
  const dir = -1.78 + chance(2) * (0.3 + 1.0 * at)
  const k = (2 * Math.PI) / length
  return {
    x: Math.cos(dir), z: Math.sin(dir), length, k,
    amp: 0.0205 * length * (0.7 + 0.6 * Math.abs(chance(3))) * (length > 4 ? 0.6 : 1),
    phase: chance(4) * 6.283,
    speed: Math.sqrt(GRAVITY * k),
  }
})

// Agua que responde: una grilla con la ecuación de onda, empujada por el mouse y el casco
const COLS = 140
const ROWS = 72
const CELL = 0.1
const LEFT = (-COLS * CELL) / 2
const NEAR = 0.66
const RIPPLE_SPEED = 1.15
const STEP = 1 / 60

const HORIZON = 0.36
// Cuánto sigue el agua debajo de su cuadro, en altos del cuadro
const SPILL = 0.3

// El Thousand Sunny cruza en CROSS segundos y vuelve a salir cada EVERY
const CROSS = 26
const EVERY = 36
const FIRST = 0.5
const SHIP_Z = 2.3
// Alto del dibujo donde le llega el agua
const WATERLINE = 0.87

const glsl = (n: number) => n.toFixed(4)

// Con `lit` calcula luz y espuma; sin él, solo la forma del agua
const seaVertex = (lit: boolean) => `
attribute vec3 a_seed;
uniform vec4 u_view; // ancho, alto, horizonte y escala, en px
uniform float u_time;
uniform float u_dpr;
uniform highp sampler2D u_water; // altura, pendiente en x y z, y espuma
uniform vec3 u_ship; // x, media eslora y si está en pantalla
uniform float u_bias; // acerca los puntos para que su propia ola no los tape
varying vec4 v_color;

vec4 cell(vec2 at) {
  return texture2D(u_water, (at + 0.5) / vec2(${glsl(COLS)}, ${glsl(ROWS)}));
}
vec4 water(vec2 at) {
  vec2 g = clamp((at - vec2(${glsl(LEFT)}, ${glsl(NEAR)})) / ${glsl(CELL)}, vec2(0.0), vec2(${glsl(COLS - 1.01)}, ${glsl(ROWS - 1.01)}));
  vec2 i = floor(g);
  vec2 f = g - i;
  return mix(
    mix(cell(i), cell(i + vec2(1.0, 0.0)), f.x),
    mix(cell(i + vec2(0.0, 1.0)), cell(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  float s = a_seed.y;
  float r = a_seed.z;
  float z = 1.0 / s;
  float x = a_seed.x * z * u_view.x * 0.72 / u_view.w;
  vec3 p = vec3(x, 0.0, z);
  vec2 slope = vec2(0.0);
  // Cuánto se comprime el agua en cada eje: donde se pliega, rompe
  vec3 squeeze = vec3(0.0);
  vec3 before = vec3(0.0);
  float fit, ph, a, c, n;
  // Rachas de viento: zonas picadas y zonas lisas que se van corriendo
  float gust = 0.72 + 0.28 * sin(x * 0.55 + u_time * 0.16 + 1.7 * sin(z * 0.38 - u_time * 0.11));
  ${WAVES.map((w) => `
  // De lejos las olas cortas se funden, si no parpadean
  fit = clamp(${glsl(w.length * 2.4)} / z, 0.0, 1.0)${w.length < 2.2 ? ' * gust' : ''};
  a = ${glsl(w.amp)} * fit * fit;
  ph = ${glsl(w.k)} * (${glsl(w.x)} * x + ${glsl(w.z)} * z) - ${glsl(w.speed)} * u_time + ${glsl(w.phase)};
  n = sin(ph);
  c = cos(ph);
  p.y += a * n;
  p.xz += vec2(${glsl(w.x)}, ${glsl(w.z)}) * a * ${glsl(STEEP)} * c;${lit ? `
  slope += vec2(${glsl(w.x)}, ${glsl(w.z)}) * ${glsl(w.k)} * a * c;
  squeeze += vec3(${glsl(w.x * w.x)}, ${glsl(w.z * w.z)}, ${glsl(w.x * w.z)}) * ${glsl(STEEP * w.k)} * a * n;
  before += vec3(${glsl(w.x * w.x)}, ${glsl(w.z * w.z)}, ${glsl(w.x * w.z)}) * ${glsl(STEEP * w.k)} * a * (n * ${glsl(Math.cos(Math.min(1.5, w.speed * 0.55)))} + c * ${glsl(Math.sin(Math.min(1.5, w.speed * 0.55)))});` : ''}`).join('')}

  vec4 w = water(vec2(x, z));
  p.y += w.x;
  // Pegada a la cámara la ola se aplana: si no, una sola cresta tapa todo lo de adelante
  p = mix(p, vec3(x, 0.0, z), 0.8 * smoothstep(0.55, 1.35, s));
  float foam = 0.0;
  float spray = 0.0;
${lit ? `  slope += w.yz;

  float h = p.y / 0.27;
  vec3 view = normalize(vec3(-p.x, 1.0 - p.y, -p.z));
  // Cada punto refleja apenas distinto: de ahí salen los destellos
  vec2 rough = (fract(r * vec2(57.3, 91.7)) - 0.5) * 0.16;
  vec3 normal = normalize(vec3(-slope.x - rough.x, 1.0, -slope.y - rough.y));
  float facing = max(dot(normal, view), 0.0);

  // La cresta rompe donde la ola se pliega; atrás queda un velo que se va abriendo
  float now = 1.0 - (1.0 - squeeze.x) * (1.0 - squeeze.y) + squeeze.z * squeeze.z;
  float past = 1.0 - (1.0 - before.x) * (1.0 - before.y) + before.z * before.z;
  foam = smoothstep(0.5, 0.86, now + (r - 0.5) * 0.3);
  // El velo no es una mancha: se deshilacha en vetas finas
  float lace = abs(sin(x * 5.0 + 2.2 * sin(z * 3.1 + x * 1.3)) * sin(z * 8.0 + 1.8 * sin(x * 4.3 - z)));
  foam = max(foam, smoothstep(0.45, 1.0, past) * smoothstep(0.34, 0.06, lace) * 0.7);
  foam = max(foam, w.w * step(0.3, r));
  // Gotas que el viento arranca de la cresta
  spray = foam * step(0.9, fract(r * 31.3));
  float hop = fract(u_time * 0.8 + r * 17.0);
  p.y += spray * hop * (1.0 - hop) * 0.2;
  p.x -= spray * hop * 0.1;
  // Espuma pegada al casco y estela en V hacia popa
  vec2 ship = vec2(x - u_ship.x, z - ${glsl(SHIP_Z)});
  float hull = smoothstep(1.35, 0.8, length(ship / vec2(u_ship.y, 0.34)));
  float back = max(ship.x, 0.0);
  float v = (abs(ship.y) - 0.1 - 0.16 * back) * 9.0;
  float wake = exp(-v * v) * exp(-back * 0.55) * step(0.0, ship.x);
  foam = max(foam, max(hull, wake) * step(0.4, r) * u_ship.z);

  // De frente se ve el fondo oscuro, de costado el cielo; la cresta fina deja pasar luz
  float sky = 0.04 + 0.96 * pow(1.0 - facing, 4.0);
  float side = clamp(0.5 + dot(slope, vec2(-0.55, 0.75)), 0.0, 1.0);
  float glow = smoothstep(0.1, 1.3, h) * side;
  float shade = 0.13 + 0.85 * side * side * side + 0.3 * sky + 0.45 * glow;
  // Un solo azul: más luz lo aclara, nunca lo vuelve celeste
  float lit = shade * 1.5;
  vec3 color = mix(vec3(0.1, 0.42, 1.0) * min(lit, 1.0), vec3(0.74, 0.84, 1.0), clamp((lit - 1.0) * 0.55, 0.0, 0.8));
  vec3 middle = normalize(view + normalize(vec3(-0.55, 0.42, 0.75)));
  float glint = pow(max(dot(normal, middle), 0.0), 320.0);
  color = mix(color, vec3(1.0), clamp(max(foam, glint * 1.2), 0.0, 1.0));
  v_color = vec4(color, clamp(0.45 + shade * 0.9 + foam, 0.0, 1.0) * smoothstep(0.0, 0.1, s));` : ''}

  p.z = max(p.z, 0.3);
  vec2 px = vec2(u_view.x * 0.5 + p.x / p.z * u_view.w, u_view.z + (1.0 - p.y) / p.z * u_view.w);
  gl_Position = vec4(px / u_view.xy * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 1.0 - 0.55 * (1.0 + u_bias) / p.z, 1.0);
  gl_PointSize = u_dpr * (1.5 + 2.1 * min(s, 1.1)) * (0.65 + 0.7 * r) * (1.0 + foam * 0.4) * (1.0 - spray * 0.35);
}`

const SHIP_VERTEX = `
attribute vec2 a_pos; // en altos de barco, desde la línea de flotación
attribute float a_light;
attribute vec3 a_move; // vela, bandera y azar
uniform vec4 u_view;
uniform vec4 u_place; // x, y, alto e inclinación
uniform float u_time;
uniform float u_dpr;
uniform float u_dot;
uniform float u_mask; // 1: silueta negra que tapa el mar de atrás
varying vec4 v_color;

void main() {
  vec2 p = a_pos;
  p.x -= a_move.x * (0.012 + 0.02 * sin(u_time * 1.7 + p.y * 9.0 + p.x * 4.0));
  p.y += a_move.x * 0.008 * sin(u_time * 1.3 + p.x * 11.0);
  p.y += a_move.y * 0.011 * sin(u_time * 7.0 + a_move.y * 5.0);
  p += 0.0014 * vec2(sin(u_time * 1.9 + a_move.z * 40.0), cos(u_time * 1.6 + a_move.z * 70.0));

  float c = cos(u_place.w);
  float s = sin(u_place.w);
  vec2 q = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  // Bajo el agua se apaga en vez de cortarse
  float under = smoothstep(-0.02, 0.045, q.y + 0.012 * sin(q.x * 22.0 + u_time * 2.0));
  v_color = vec4(vec3(1.0 - u_mask), mix(a_light, 1.0, u_mask) * (1.0 - under));

  vec2 px = u_place.xy + q * u_place.z;
  gl_Position = vec4(px / u_view.xy * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  gl_PointSize = u_dpr * u_dot * mix(0.85 + 0.35 * a_move.z, 1.9, u_mask);
}`

const inside = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) =>
  Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)

// Cada punto del dibujo: posición, brillo y cuánto lo mueve el viento
function sampleShip(img: HTMLImageElement, rows: number) {
  const cols = Math.round((rows * img.naturalWidth) / img.naturalHeight)
  const off = document.createElement('canvas')
  off.width = cols
  off.height = rows
  const ctx = off.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, cols, rows)
  const data = ctx.getImageData(0, 0, cols, rows).data
  const out: number[] = []
  for (let i = 0; i < cols * rows; i++) {
    // En blanco: los colores pasan a brillo y los contornos oscuros quedan como huecos
    const light = (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255
    if (data[i * 4 + 3] < 140) continue
    const u = ((i % cols) + 0.5 + (Math.random() - 0.5) * 0.4) / cols
    const v = (Math.floor(i / cols) + 0.5 + (Math.random() - 0.5) * 0.4) / rows
    const sail = Math.max(inside(u, v, 0.46, 0.35, 0.33, 0.18), inside(u, v, 0.81, 0.42, 0.09, 0.11))
    const flag = v < 0.08 && u < 0.462 ? (0.462 - u) / 0.065 : 0
    out.push(
      ((u - 0.5) * cols) / rows, v - WATERLINE,
      light < 0.3 ? 0 : Math.min(1, 0.16 + light ** 2.2),
      sail, flag, Math.random(),
    )
  }
  return new Float32Array(out)
}

export default function Sea() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas && getContext(canvas)
    if (!canvas || !gl) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let sea: WebGLProgram
    let boat: WebGLProgram
    // La superficie, invisible: solo sirve para que cada ola tape lo que tiene detrás
    let sheet: WebGLProgram
    let sheetBuffer: WebGLBuffer | null = null
    let sheetIndex: WebGLBuffer | null = null
    let sheetCount = 0
    let seaBuffer: WebGLBuffer | null = null
    let boatBuffer: WebGLBuffer | null = null
    let img: HTMLImageElement | null = null
    let W = 0
    let H = 0
    let full = 0
    let horizon = 0
    let unit = 0
    let seaCount = 0
    // Puntos de agua que quedan detrás del barco
    let behind = 0
    let boatCount = 0
    let boatH = 0
    let boatDot = 0
    let time = 0
    let visible = false
    let raf = 0
    let texture: WebGLTexture | null = null
    const height = new Float32Array(COLS * ROWS)
    const speed = new Float32Array(COLS * ROWS)
    const water = new Float32Array(COLS * ROWS * 4)
    // El barco pesa, pero el agua lo arrastra: copia su altura y también su velocidad
    const hull = { x: 0, y: 0, vy: 0, tilt: 0, vtilt: 0, seaY: 0, seaTilt: 0, afloat: false }

    // Empuja el agua hacia (dx, dz); sin dirección, la hunde y levanta un anillo
    function push(x: number, z: number, radius: number, dx: number, dz: number, force: number) {
      const cx = (x - LEFT) / CELL
      const cz = (z - NEAR) / CELL
      const r = radius / CELL
      const reach = Math.ceil(r * 2.5)
      for (let j = Math.max(1, Math.round(cz) - reach); j <= Math.min(ROWS - 2, Math.round(cz) + reach); j++) {
        for (let i = Math.max(1, Math.round(cx) - reach); i <= Math.min(COLS - 2, Math.round(cx) + reach); i++) {
          const u = (i - cx) / r
          const v = (j - cz) / r
          const d = u * u + v * v
          speed[j * COLS + i] += force * Math.exp(-d) * (dx || dz ? u * dx + v * dz : d - 1)
        }
      }
    }

    function stepWater() {
      const pull = (RIPPLE_SPEED / CELL) ** 2 * STEP
      for (let j = 1; j < ROWS - 1; j++) {
        for (let i = 1; i < COLS - 1; i++) {
          const n = j * COLS + i
          const lap = height[n - 1] + height[n + 1] + height[n - COLS] + height[n + COLS] - 4 * height[n]
          speed[n] = (speed[n] + lap * pull) * 0.988
        }
      }
      for (let j = 1; j < ROWS - 1; j++) {
        for (let i = 1; i < COLS - 1; i++) {
          const n = j * COLS + i
          // Los bordes absorben: si no, las ondas rebotan contra una pared invisible
          const rim = Math.min(i, j, COLS - 1 - i, ROWS - 1 - j)
          if (rim < 8) speed[n] *= 0.86 + rim * 0.0175
          height[n] = (height[n] + speed[n] * STEP) * 0.998
          water[n * 4 + 3] = Math.max(water[n * 4 + 3] * 0.978, Math.min(1, (Math.abs(speed[n]) - 0.16) * 3))
        }
      }
    }

    function uploadWater() {
      for (let n = COLS; n < COLS * (ROWS - 1); n++) {
        water[n * 4] = height[n]
        water[n * 4 + 1] = (height[n + 1] - height[n - 1]) / (2 * CELL)
        water[n * 4 + 2] = (height[n + COLS] - height[n - COLS]) / (2 * CELL)
      }
      gl!.bindTexture(gl!.TEXTURE_2D, texture)
      gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl!.RGBA, gl!.FLOAT, water)
    }

    function buildSea() {
      const count = Math.min(90000, Math.round((W * unit * 2.3) / 6.5))
      const seeds: number[] = []
      const last = (full - horizon) / unit
      behind = 0
      for (let i = 0; i < count; i++) {
        // De atrás hacia adelante, así lo cercano tapa a lo lejano
        const s = 0.02 + ((i + Math.random()) / count) * 1.9
        if (Math.random() > Math.min(1, Math.max(0, (last + 0.12 - s) / (last - 0.5))) ** 2) continue
        seeds.push(Math.random() * 2 - 1, s, Math.random())
        if (1 / s > SHIP_Z) behind = seeds.length / 3
      }
      seaCount = seeds.length / 3
      gl!.bindBuffer(gl!.ARRAY_BUFFER, seaBuffer)
      gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(seeds), gl!.STATIC_DRAW)
    }

    function buildSheet() {
      const across = 100
      const deep = 130
      const last = (full - horizon) / unit + 0.25
      const corners: number[] = []
      const faces: number[] = []
      for (let j = 0; j <= deep; j++) {
        for (let i = 0; i <= across; i++) {
          corners.push((i / across) * 2.4 - 1.2, 0.02 + (j / deep) * last, 0.5)
          const n = j * (across + 1) + i
          if (i < across && j < deep) faces.push(n, n + 1, n + across + 1, n + 1, n + across + 2, n + across + 1)
        }
      }
      sheetCount = faces.length
      gl!.bindBuffer(gl!.ARRAY_BUFFER, sheetBuffer)
      gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(corners), gl!.STATIC_DRAW)
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, sheetIndex)
      gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl!.STATIC_DRAW)
    }

    function buildBoat() {
      if (!img) return
      const waterY = horizon + unit / SHIP_Z
      boatH = Math.min((waterY - 14) / WATERLINE, W * 0.95)
      const rows = Math.round(Math.min(270, boatH / 2.1))
      boatDot = (boatH / rows) * 1.42
      const dots = sampleShip(img, rows)
      boatCount = dots.length / 6
      gl!.bindBuffer(gl!.ARRAY_BUFFER, boatBuffer)
      gl!.bufferData(gl!.ARRAY_BUFFER, dots, gl!.STATIC_DRAW)
    }

    function setSize() {
      W = canvas!.clientWidth
      full = canvas!.clientHeight
      H = full / (1 + SPILL)
      canvas!.width = W * dprFor(W)
      canvas!.height = full * dprFor(W)
      horizon = H * HORIZON
      unit = H - horizon
      gl!.viewport(0, 0, canvas!.width, canvas!.height)
      buildSea()
      buildSheet()
      buildBoat()
    }

    function init() {
      sea = createProgram(gl!, seaVertex(true))
      boat = createProgram(gl!, SHIP_VERTEX)
      sheet = createProgram(gl!, seaVertex(false), 'void main() { gl_FragColor = vec4(0.0); }')
      seaBuffer = gl!.createBuffer()
      sheetBuffer = gl!.createBuffer()
      sheetIndex = gl!.createBuffer()
      boatBuffer = gl!.createBuffer()
      gl!.getExtension('OES_texture_float')
      texture = gl!.createTexture()
      gl!.bindTexture(gl!.TEXTURE_2D, texture)
      for (const name of [gl!.TEXTURE_MIN_FILTER, gl!.TEXTURE_MAG_FILTER]) gl!.texParameteri(gl!.TEXTURE_2D, name, gl!.NEAREST)
      for (const name of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, name, gl!.CLAMP_TO_EDGE)
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, COLS, ROWS, 0, gl!.RGBA, gl!.FLOAT, water)
      setSize()
    }

    // La misma agua que dibuja el shader. Las olas también corren los puntos de lado:
    // hay que buscar cuál terminó en (x, z) para saber a qué altura está ahí
    function surface(x: number, z: number) {
      let qx = x
      let qz = z
      let y = 0
      let dx = 0
      for (let turn = 0; turn < 4; turn++) {
        const gust = 0.72 + 0.28 * Math.sin(qx * 0.55 + time * 0.16 + 1.7 * Math.sin(qz * 0.38 - time * 0.11))
        let dz = 0
        y = dx = 0
        for (const w of WAVES) {
          const fit = Math.min(1, (w.length * 2.4) / qz) * (w.length < 2.2 ? gust : 1)
          const a = w.amp * fit * fit
          const ph = w.k * (w.x * qx + w.z * qz) - w.speed * time + w.phase
          y += a * Math.sin(ph)
          dx += w.x * a * STEEP * Math.cos(ph)
          dz += w.z * a * STEEP * Math.cos(ph)
        }
        qx = x - dx
        qz = z - dz
      }
      const i = Math.round((qx - LEFT) / CELL)
      const j = Math.round((qz - NEAR) / CELL)
      const ripple = i > 0 && i < COLS && j > 0 && j < ROWS ? height[j * COLS + i] : 0
      return { y: y + ripple, dx }
    }

    // Dónde va el barco ahora, en pantalla y en el agua
    function course() {
      const t = reduceMotion ? CROSS / 2 : (time - FIRST) % EVERY
      const boatW = boatH * 0.73
      // En el teléfono entra y sale rápido, y se queda en el medio, donde se ve entero
      const u = t / CROSS - 0.5
      const along = 0.5 + (W < 700 ? 0.2 * u + 3.2 * u ** 3 : u)
      const scale = unit / SHIP_Z
      const x = W + boatW * 0.7 - along * (W + boatW * 1.4) + hull.x * scale
      return { sailing: boatCount > 0 && t >= 0 && t <= CROSS, x, scale, wx: (x - W / 2) / scale, reach: (boatW * 0.36) / scale }
    }

    function stepBoat() {
      const { sailing, wx, reach } = course()
      if (!sailing) {
        hull.afloat = false
        return
      }
      // Diez puntos bajo el casco: el promedio lo sube y la pendiente de proa a popa lo inclina
      let y = 0
      let slope = 0
      let dx = 0
      for (const k of [-1, -0.5, 0, 0.5, 1]) {
        for (const side of [-0.12, 0.12]) {
          const at = surface(wx + k * reach, SHIP_Z + side)
          y += at.y / 10
          dx += at.dx / 10
          slope += (at.y * k) / (5 * reach)
        }
      }
      const tilt = Math.atan(-slope)
      if (!hull.afloat) Object.assign(hull, { x: dx, y, vy: 0, tilt, vtilt: 0, seaY: y, seaTilt: tilt, afloat: true })
      hull.vy += ((y - hull.y) * 60 + ((y - hull.seaY) / STEP - hull.vy) * 12) * STEP
      hull.vtilt += ((tilt - hull.tilt) * 45 + ((tilt - hull.seaTilt) / STEP - hull.vtilt) * 8) * STEP
      hull.seaY = y
      hull.seaTilt = tilt
      hull.y += hull.vy * STEP
      // Cada ola lo lleva un poco hacia adelante y lo devuelve
      hull.x += (dx * 0.7 - hull.x) * 0.06
      hull.tilt += hull.vtilt * STEP
      // La proa abre el agua; al caer, el casco la aparta
      push(wx - reach * 0.9, SHIP_Z, 0.2, -1, 0, 0.022)
      push(wx, SHIP_Z, 0.32, 0, 0, Math.max(0, -hull.vy) * 0.12)
    }

    function draw() {
      const { sailing, x, scale, wx, reach } = course()
      if (reduceMotion) stepBoat()
      uploadWater()

      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT)
      const useWater = (program: WebGLProgram, buffer: WebGLBuffer | null, bias: number) => {
        bindBuffer(gl!, program, buffer, [['a_seed', 3]])
        gl!.uniform4f(gl!.getUniformLocation(program, 'u_view'), W, full, horizon, unit)
        gl!.uniform1f(gl!.getUniformLocation(program, 'u_time'), time)
        gl!.uniform1f(gl!.getUniformLocation(program, 'u_dpr'), dprFor(W))
        gl!.uniform1f(gl!.getUniformLocation(program, 'u_bias'), bias)
        gl!.uniform3f(gl!.getUniformLocation(program, 'u_ship'), wx, reach, sailing ? 1 : 0)
      }
      gl!.enable(gl!.DEPTH_TEST)
      gl!.colorMask(false, false, false, false)
      useWater(sheet, sheetBuffer, 0)
      gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, sheetIndex)
      gl!.drawElements(gl!.TRIANGLES, sheetCount, gl!.UNSIGNED_SHORT, 0)
      gl!.colorMask(true, true, true, true)
      gl!.depthMask(false)
      const seaPass = (first: number, count: number) => {
        gl!.enable(gl!.DEPTH_TEST)
        useWater(sea, seaBuffer, 0.035)
        gl!.drawArrays(gl!.POINTS, first, count)
        gl!.disable(gl!.DEPTH_TEST)
      }

      seaPass(0, behind)
      if (sailing) {
        bindBuffer(gl!, boat, boatBuffer, [['a_pos', 2], ['a_light', 1], ['a_move', 3]])
        gl!.uniform4f(gl!.getUniformLocation(boat, 'u_view'), W, full, horizon, unit)
        gl!.uniform4f(
          gl!.getUniformLocation(boat, 'u_place'),
          x, horizon + (1 - hull.y) * scale, boatH, hull.tilt,
        )
        gl!.uniform1f(gl!.getUniformLocation(boat, 'u_time'), time)
        gl!.uniform1f(gl!.getUniformLocation(boat, 'u_dpr'), dprFor(W))
        gl!.uniform1f(gl!.getUniformLocation(boat, 'u_dot'), boatDot)
        for (const mask of [1, 0]) {
          gl!.uniform1f(gl!.getUniformLocation(boat, 'u_mask'), mask)
          gl!.drawArrays(gl!.POINTS, 0, boatCount)
        }
      }
      seaPass(behind, seaCount - behind)
      gl!.depthMask(true)
    }

    let last = 0
    let pending = 0
    function animate(now = 0) {
      raf = requestAnimationFrame(animate)
      if (now - last < MIN_FRAME) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visible) return
      time += dt
      // Pasos fijos: el agua se comporta igual a 60 que a 144 Hz
      for (pending += dt; pending >= STEP; pending -= STEP) {
        stepBoat()
        stepWater()
      }
      draw()
    }

    // Solo el mouse: con el dedo se está scrolleando
    let from: { x: number; z: number } | null = null
    function locate(e: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      const s = (e.clientY - rect.top - horizon) / unit
      if (e.pointerType !== 'mouse' || !visible || s < 0.13 || s > 1.4) return null
      return { x: (e.clientX - rect.left - W / 2) / unit / s, z: 1 / s }
    }
    const onMove = (e: PointerEvent) => {
      const to = locate(e)
      if (to && from) {
        const dx = to.x - from.x
        const dz = to.z - from.z
        const far = Math.hypot(dx, dz)
        // Un surco continuo aunque el mouse vaya rápido
        const steps = Math.min(12, Math.ceil(far / 0.12))
        const force = Math.min(2.2, far * 14) / Math.max(1, steps)
        for (let i = 1; i <= steps; i++) {
          push(from.x + (dx * i) / steps, from.z + (dz * i) / steps, 0.16 + 0.05 * to.z, dx / far, dz / far, force)
        }
      }
      from = to
    }
    const onDown = (e: PointerEvent) => {
      const at = locate(e)
      if (at) push(at.x, at.z, 0.2 + 0.06 * at.z, 0, 0, 2.6)
    }

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    io.observe(canvas)
    const ro = new ResizeObserver(() => {
      if (canvas.clientWidth === W && canvas.clientHeight === full) return
      setSize()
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

    const sunny = new Image()
    sunny.src = '/figures/sunny.webp'
    sunny.onload = () => {
      img = sunny
      buildBoat()
      draw()
    }

    init()
    draw()
    if (!reduceMotion) {
      animate()
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerdown', onDown)
    }

    return () => {
      sunny.onload = null
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%' }} />
}
