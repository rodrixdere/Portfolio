import { TAU, between, clamp, layer, many, mix, points, trace, type Ctx, type Scene } from './burst'
import { COVER, LOOSE, OPEN, STREAM } from './burst.petals'
import { LETTERS, RING } from './burst.sign'

// Se anima a 12 dibujos por segundo, como el original
const FPS = 12
const GROW = [0.16, 0.34, 0.56, 0.78, 1]
const FULL = (GROW.length + COVER.length) / FPS
const OPENS = 15 / FPS
const LEAVE = 2.6
const GONE = 2.88
const END = 3.3

const whole = (drawing: string[]) => {
  const path = new Path2D()
  drawing.forEach((list) => path.addPath(trace(points(list))))
  return path
}
// Un pétalo suelto llevado a su propio centro, para poder girarlo
const single = (list: string) => {
  const all = points(list)
  const [cx, cy] = [0, 1].map((k) => all.reduce((sum, p) => sum + p[k], 0) / all.length)
  return trace(all.map(([x, y]) => [x - cx, y - cy]))
}

export default function luffy(ctx: Ctx, W: number, H: number): Scene {
  const tall = H > W
  const pixel = ctx.canvas.width / W
  const unit = Math.max(W / 480, H / 480)
  const [letters, ring] = [LETTERS, RING].map(whole)
  const [stream, cover, open] = [whole(STREAM), COVER.map(whole), OPEN.map(whole)]
  // En el teléfono el ramo queda abajo a la derecha y los pétalos suben
  const frame = tall ? new DOMMatrix([0, -H / 480, W / 270, 0, 0, H]) : new DOMMatrix([W / 480, 0, 0, H / 270, 0, 0])

  // Blanco plano con el borde rosado. Primero todos los bordes: donde se enciman no queda línea
  const petals = (list: Path2D[], glow = 1) => {
    ctx.lineJoin = 'round'
    for (const [width, color] of [[9, '150 62 112 / 0.16'], [5.5, '172 80 130 / 0.26'], [2.4, '226 156 194 / 0.75']] as const) {
      ctx.strokeStyle = `rgb(${color})`
      ctx.lineWidth = width * glow
      for (const shape of list) ctx.stroke(shape)
    }
    ctx.fillStyle = '#fffbfd'
    for (const shape of list) ctx.fill(shape, 'evenodd')
  }
  const sheet = (list: [shape: Path2D, grow: number][]) => {
    ctx.save()
    ctx.scale(unit, unit)
    petals(list.map(([shape, grow]) => {
      const placed = new Path2D()
      placed.addPath(shape, new DOMMatrix().scale(1 / unit).multiply(frame).translate(0, 270).scale(grow).translate(0, -270))
      return placed
    }))
    ctx.restore()
  }

  const shapes = [...STREAM.slice(7, 30), ...LOOSE, ...LOOSE].map(single)
  const loose = many(tall ? 120 : 230, (i) => ({
    shape: shapes[i % shapes.length], x: between(-0.1, 1), y: between(-0.12, 1.02), size: between(0.55, 1.05),
    vx: between(0.02, 0.09), vy: between(0.05, 0.16), turn: between(0, TAU), spin: between(-1.6, 1.6), flip: between(0, TAU),
    // El aire se va limpiando: la mayoría sale enseguida
    until: i % 5 ? between(OPENS + 0.45, OPENS + 1.25) : between(LEAVE, END),
  }))
  const drift = (t: number) => {
    const age = t - OPENS
    for (const p of loose) {
      const left = clamp((p.until - t) * 5)
      if (!left) continue
      const rush = (1 - Math.exp(-6 * age)) * 0.1
      ctx.save()
      ctx.translate((p.x + p.vx * age + rush) * W, (p.y + p.vy * age) * H)
      ctx.rotate(p.turn + p.spin * age)
      // De canto se ve finito, de frente entero
      ctx.scale(unit * p.size * left, unit * p.size * left * mix(0.35, 1, Math.abs(Math.cos(p.flip + age * 3))))
      petals([p.shape], 0.8)
      ctx.restore()
    }
  }

  // Rayones secos, acostados como las grietas de la madera
  const scratches = new Path2D()
  many(230, () => {
    const [x, y] = [between(317, 1573), between(36, 1036)]
    const [long, thick] = [between(4, 21), between(0.8, 2.6)]
    scratches.moveTo(x - long, y)
    scratches.lineTo(x + long * between(-0.4, 0.2), y - thick)
    scratches.lineTo(x + long, y + between(-1.5, 1.5))
    scratches.lineTo(x + long * between(-0.3, 0.4), y + thick)
  })

  // El cartel ocupa 1256 x 1000 dentro de su lienzo; va tan grande como entre
  const fit = Math.min((W * 0.92) / 1256, (H * 0.9) / 1000)
  const stretch = Math.min(1.45, (H * 0.9) / (1000 * fit))
  const sign = (c: Ctx, scale: number, glow = 0) => {
    c.save()
    c.translate(W / 2, H / 2)
    c.scale(fit * scale, fit * scale * stretch)
    c.translate(-945, -536)
    c.shadowBlur = glow
    for (const [path, color, halo] of [[letters, '#e20c16', '#a3060f'], [ring, '#dfe40b', '#6f7206']] as const) {
      c.shadowColor = halo
      c.fillStyle = color
      c.fill(path, 'evenodd')
    }
    c.shadowBlur = 0
    c.fillStyle = '#050304'
    c.fill(scratches)
    c.restore()
  }
  // Quieto se usa ya dibujado: el resplandor es caro de repetir en cada cuadro
  const still = layer(ctx.canvas.width, ctx.canvas.height)
  const c = still.getContext('2d') as Ctx
  c.scale(pixel, pixel)
  sign(c, 1, 34 * fit * pixel)

  const draw = (now: number) => {
    const step = Math.floor(now * FPS)
    const t = step / FPS
    if (now < FULL) {
      const giant = step - GROW.length
      const small: [Path2D, number] = [stream, GROW[step] ?? 1 + (giant + 1) * 0.05]
      return sheet(giant < 0 ? [small] : [small, [cover[giant], 1]])
    }
    if (now < OPENS) {
      ctx.fillStyle = '#fffbfd'
      ctx.fillRect(0, 0, W, H)
      return
    }
    // Al irse, el cartel pasa por encima de la cámara y se lleva el negro
    const leave = clamp((now - LEAVE) / (GONE - LEAVE))
    if (leave < 1) {
      ctx.fillStyle = `rgb(5 3 4 / ${1 - leave ** 2})`
      ctx.fillRect(0, 0, W, H)
      if (leave) sign(ctx, 1 + leave ** 3 * 11)
      else ctx.drawImage(still, 0, 0, W, H)
    }
    drift(t)
    const giant = open[Math.floor((now - OPENS) * FPS)]
    if (giant) sheet([[giant, 1]])
  }
  return { draw, still: [FULL, OPENS], end: END, pose: (t) => (t > LEAVE && t < GONE ? t : Math.floor(t * FPS)) }
}
