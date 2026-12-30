import joker from './burst.joker'
import luffy from './burst.luffy'

export type Burst = 'joker' | 'luffy'
export interface BurstStart {
  kind: Burst
  width: number
  height: number
  dpr: number
  /** Date.now() del arranque: el hilo aparte no comparte el reloj de la página */
  start: number
}
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
export interface Scene {
  draw: (t: number) => void
  /** Tramo tapado en el que se cambia la cara, en segundos */
  still: [from: number, to: number]
  end: number
  /** Número de dibujo: mientras no cambie, no se repinta */
  pose?: (t: number) => number
}

export const TAU = Math.PI * 2
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const between = (a: number, b: number) => mix(a, b, Math.random())
export const many = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i))

/** Lienzo aparte, dentro o fuera del hilo de la página */
export const layer = (width: number, height: number) =>
  typeof document === 'undefined' ? new OffscreenCanvas(width, height)
    : Object.assign(document.createElement('canvas'), { width, height })

export type Point = [x: number, y: number]
export const points = (list: string) => list.split(' ').map((p) => p.split(',').map(Number) as Point)

/** Contorno curvo que respeta los picos; con `lobes`, solo son pico los encuentros entre dos panzas */
export function trace(list: Point[], lobes = false) {
  const path = new Path2D()
  const half = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  corners(list).forEach(({ at, prev, next, turn }, i) => {
    const from = half(prev, at)
    const to = half(at, next)
    if (!i) path.moveTo(...from)
    if (lobes ? turn > -0.3 : Math.abs(turn) < 1) path.quadraticCurveTo(...at, ...to)
    else {
      path.lineTo(...at)
      path.lineTo(...to)
    }
  })
  path.closePath()
  return path
}

/** Cada vértice con su giro: positivo hacia afuera, negativo donde el contorno se mete */
export function corners(list: Point[]) {
  const near = (i: number) => list[(i + list.length) % list.length]
  const side = Math.sign(list.reduce((sum, [x, y], i) => sum + x * near(i + 1)[1] - near(i + 1)[0] * y, 0))
  return list.map((at, i) => {
    const [prev, next] = [near(i - 1), near(i + 1)]
    const turn = Math.atan2(next[1] - at[1], next[0] - at[0]) - Math.atan2(at[1] - prev[1], at[0] - prev[0])
    return { at, prev, next, turn: side * (turn - TAU * Math.round(turn / TAU)) }
  })
}

/** Dibuja la escena cuadro a cuadro; devuelve cómo cortarla */
export function play(ctx: Ctx, { kind, width, height, dpr, start }: BurstStart) {
  const { draw, still, end, pose = (t) => t } = (kind === 'joker' ? joker : luffy)(ctx, width, height)
  let frame = 0
  let last = -1
  const tick = () => {
    frame = requestAnimationFrame(tick)
    const t = (Date.now() - start) / 1000
    // Con todo tapado se queda quieta: la gráfica está ocupada armando la cara nueva
    if ((last >= still[0] && t < still[1]) || t - last < 1 / 70 || (t < end && pose(t) === pose(last))) return
    last = t
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    if (t > end) return cancelAnimationFrame(frame)
    draw(t)
  }
  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}
