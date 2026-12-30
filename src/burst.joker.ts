import { TAU, clamp, layer, many, mix, points, trace, type Ctx, type Point, type Scene } from './burst'
import { BLAST, BURST, CLOUDS } from './burst.clouds'

// Calcado cuadro por cuadro de la pantalla de victoria de Persona 5, en un lienzo de 960x540
// Los recorridos van por cuadro de la explosión, a 30 por segundo
type Key = [frame: number, x: number, y: number, r: number]
const STARS: Key[][] = [
  [[1, 398, 239, 16], [2, 427, 215, 18], [3, 484, 188, 24], [5, 518, 159, 19], [7, 573, 134, 18], [9, 615, 110, 17]],
  [[2, 306, 245, 19], [3, 313, 219, 24], [4, 317, 190, 23], [5, 324, 160, 25], [7, 339, 102, 27], [9, 361, 55, 26], [11, 388, 8, 24]],
  [[6, 392, 226, 9], [7, 397, 224, 14], [8, 402, 222, 9]],
  [[8, 365, 504, 22], [9, 430, 512, 19], [11, 470, 520, 16], [13, 503, 510, 14], [14, 526, 533, 13]],
  [[9, 7, 196, 13], [11, 9, 176, 16], [13, 8, 162, 20], [15, 6, 150, 12]],
  [[12, 262, 402, 9], [13, 234, 437, 14], [14, 197, 476, 17], [15, 156, 523, 18], [16, 120, 560, 16]],
]
const GLINTS: Key[][] = [
  [[1, 126, 312, 12], [2, 75, 311, 15], [3, 17, 307, 16]],
  [[3, 270, 262, 12], [4, 258, 235, 22], [5, 245, 206, 24], [7, 218, 125, 24], [9, 168, 53, 22], [11, 110, -20, 20]],
  [[4, 197, 290, 20], [5, 168, 290, 22], [7, 144, 391, 22], [9, 97, 413, 24], [11, 40, 440, 18]],
  [[7, 330, 292, 14], [9, 335, 266, 22], [11, 262, 258, 24], [13, 201, 235, 23], [14, 175, 222, 26], [15, 142, 214, 29], [16, 101, 214, 29], [17, 54, 211, 29], [18, 10, 209, 28]],
  [[7, 540, 408, 13], [9, 581, 422, 15], [11, 641, 450, 14], [13, 694, 483, 13], [15, 740, 510, 9]],
  [[9, 312, 420, 9], [11, 305, 456, 14], [13, 301, 495, 15], [14, 301, 516, 13], [15, 300, 540, 12]],
  [[9, 540, 480, 9], [11, 585, 508, 13], [12, 610, 532, 12]],
  [[12, 470, 302, 7], [13, 494, 300, 10], [15, 549, 291, 9], [17, 600, 284, 8]],
  [[13, 200, 410, 6], [14, 183, 425, 10], [15, 162, 435, 11], [16, 140, 446, 9]],
  [[14, 311, 240, 9], [15, 306, 226, 8], [16, 303, 216, 7]],
]
// El estallido: enorme al reventar detrás de las nubes, y el chico que queda cuando se despejan
const BIG: Key[] = [[0, 284, 345, 0.18], [1, 300, 345, 0.62], [2, 316, 346, 0.88], [3, 330, 346, 1], [4, 330, 346, 0.94], [5, 330, 346, 0.6]]
const SMALL: Key[] = [[8, 312, 330, 0.5], [9, 312, 330, 0.62], [11, 315, 329, 0.88], [13, 339, 330, 1.03], [15, 345, 338, 1.06], [18, 358, 336, 1.02], [22, 372, 336, 1]]
const TIPS = '-133,-227 -70,-240 -23,-266 24,-199 53,-188 71,-167 110,-157 144,-110 197,-90 176,-21 173,37 210,115 140,188 74,190 24,194 -40,180 -108,185 -150,120 -248,41 -180,-20 -215,-91 -167,-133 -149,-165'

const at = (keys: Key[], f: number): Key | undefined => {
  const k = keys.findIndex(([frame]) => frame > f)
  if (k < 1) return
  const [a, b] = [keys[k - 1], keys[k]]
  const u = (f - a[0]) / (b[0] - a[0])
  return [f, mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u)]
}

const SPLASH = [
  ['0,435 26,396 48,398 74,383 110,388 132,401 128,425 150,454 137,480 137,502 158,540 0,540'],
  ['501,23 523,18 540,19 554,24 563,33 565,40 563,53 558,60 525,88 525,111 518,130 522,132 542,126 393,213 393,216 435,207 474,203 478,198 480,179 489,165 504,156 535,152 556,160 570,159 587,168 590,183 588,212 658,196 683,200 699,213 711,239 713,273 693,336 695,339 740,261 744,219 737,202 735,176 743,159 756,144 786,136 809,144 824,161 831,215 821,254 795,288 725,341 653,380 646,383 669,362 666,360 608,380 554,410 566,412 674,406 688,393 689,385 696,375 744,348 801,340 839,350 852,360 860,376 859,403 851,437 819,473 793,493 767,503 707,513 646,504 608,478 546,464 486,466 437,487 459,471 464,466 365,515 327,523 288,517 220,495 196,495 151,503 105,505 29,539 0,539 0,360 29,270 26,239 28,198 38,166 45,123 58,98 71,91 83,92 89,102 88,125 83,143 59,176 63,191 63,218 71,218 60,223 51,237 36,274 35,286 51,260 62,250 64,240 81,215 100,165 135,117 176,72 156,113 155,128 184,102 199,102 228,92 241,78 234,98 238,101 270,74 323,51 342,48 359,48 384,54 403,66 420,105 462,50'],
  [
    '186,0 233,0 205,32 187,75 236,33 265,22 292,0 487,0 476,25 429,62 393,106 452,60 498,32 555,10 560,0 831,0 800,45 770,63 792,107 793,161 782,199 760,234 809,195 858,174 861,169 866,124 846,120 830,110 817,139 810,96 811,60 832,26 860,0 960,0 960,251 947,270 900,275 834,315 729,413 845,276 773,338 730,365 699,383 596,428 563,434 467,430 380,432 311,435 257,449 177,481 177,485 359,456 479,449 360,460 317,470 299,479 185,504 92,540 37,540 123,461 176,392 186,372 186,363 132,400 81,453 33,518 23,540 0,540 0,518 22,477 76,386 112,338 150,304 99,368 102,371 160,330 217,281 228,269 240,244 245,196 240,176 227,158 204,167 180,167 155,154 131,155 120,148 116,135 136,104 138,99 135,98 107,120 94,140 75,174 64,210 72,160 51,187 41,225 41,295 31,263 27,183 34,144 90,33 112,18 133,18 157,35',
    '958,284 960,510 939,514 894,505 833,479 809,475 795,475 752,491 693,489 689,488 699,483 697,479 652,473 622,456 657,464 711,464 744,458 768,446 788,435 834,390 839,375 821,384 838,354 870,335 907,325',
  ],
  [
    '71,0 231,0 215,14 199,48 234,17 263,0 774,0 759,16 756,46 776,65 791,103 797,164 830,138 880,121 917,92 902,85 888,71 881,100 862,113 836,116 812,108 800,93 794,68 794,23 808,5 814,0 960,0 960,256 941,258 918,245 876,286 851,301 827,306 810,317 816,299 756,345 741,368 701,392 610,416 535,418 505,411 554,406 608,382 563,381 529,371 487,345 443,324 394,323 360,332 309,359 309,362 341,360 302,373 270,389 260,406 177,429 136,450 96,482 143,433 168,387 199,356 230,310 229,306 183,341 145,392 95,432 31,501 69,416 102,363 156,291 190,257 172,284 152,304 135,338 173,310 202,295 227,252 292,208 312,175 313,155 304,133 299,132 292,155 289,125 278,96 254,82 219,83 200,99 186,103 159,103 139,98 99,130 95,114 102,89 99,84 90,88 74,107 65,142 69,102 66,93 53,129 51,191 42,155 45,113 54,77 49,43 54,21',
    '959,267 960,477 935,491 919,492 909,492 851,473 814,473 758,485 730,489 775,474 822,449 830,435 867,418 896,392 887,371 884,351 854,371 873,331 876,316 896,293 909,285 936,271',
  ],
  [
    '34,0 168,0 131,33 104,69 86,103 93,83 92,77 80,89 89,63 90,46 86,45 67,80 49,132 44,62 40,48 32,47 28,32',
    '216,0 795,0 780,34 782,37 831,43 863,58 880,39 896,29 840,19 825,0 960,0 960,206 947,207 923,194 902,232 867,275 810,317 837,276 811,299 788,327 743,355 688,374 600,395 651,377 701,351 744,315 764,289 727,311 696,325 660,329 615,324 616,329 647,345 597,324 580,309 554,275 566,311 527,278 502,273 450,276 412,288 433,275 422,269 425,260 436,254 458,264 526,260 473,242 535,240 532,234 503,226 472,226 426,237 345,271 278,316 142,443 168,407 161,404 171,388 248,292 248,287 60,451 98,380 120,353 119,365 123,372 132,374 146,369 263,269 257,289 243,308 245,314 320,254 348,239 363,225 405,199 351,217 287,263 319,214 324,189 361,139 368,108 364,74 351,53 349,76 344,83 330,44 300,28 270,25 233,36 254,9 163,36 197,17',
    '956,235 960,235 960,432 880,462 912,444 929,421 945,402 951,369 946,369 930,388 934,367 915,365 899,356 895,348 894,308 910,270 879,290 911,253 942,237',
    '903,396 891,422 839,460 844,462 869,454 866,459 819,469 858,444',
  ],
  [
    '36,0 147,0 101,50 83,83 89,63 91,43 88,41 80,51 87,27 88,15 66,38 50,78 47,39 33,23',
    '228,0 960,0 960,144 922,180 911,215 876,252 892,212 813,275 798,293 779,318 733,344 764,317 779,294 778,289 764,303 773,265 734,267 716,263 697,251 669,216 630,179 609,167 623,168 610,157 579,145 542,146 560,136 514,140 481,152 410,199 417,176 410,173 377,189 314,235 374,161 390,119 392,96 388,74 359,40 317,18 274,7 210,14',
    '958,184 960,363 934,389 942,366 945,340 946,324 928,309 919,294 918,242 914,242 888,279 904,236 928,213 940,193',
    '612,193 641,222 657,252 644,243 617,234 615,238 641,258 616,248 585,244 553,237 536,228 535,222 565,223 630,234 629,223',
    '299,245 303,245 282,263 251,305 253,310 284,287 218,355 191,384 246,303 247,287',
  ],
  [
    '76,0 113,0 81,33 70,54 59,72',
    '222,0 314,0 332,19 297,6 272,2 237,3 209,11',
    '411,0 960,0 960,118 917,141 891,166 882,179 868,220 849,246 816,275 763,303 779,287 789,267 786,248 770,232 737,225 705,235 717,221 696,192 675,142 653,123 659,120 621,97 571,95 579,88 537,92 487,111 435,143 414,161 423,166 473,157 429,169 431,173 426,179 415,172 367,193 409,152 431,140 453,118 467,89 466,65 457,55 453,57 454,66 446,69 455,74 456,89 437,84 441,70 441,37 432,17',
    '958,127 960,279 939,275 918,258 909,243 906,217 910,201 927,168 894,188 916,159 941,136',
    '457,177 461,178 460,186 455,204 446,203 453,207 420,214 371,245 307,270 277,297 264,317 238,338 261,309 323,252 371,222 441,194 434,189',
    '322,221 275,263 251,290 227,322 204,363 205,357 252,273 287,241',
  ],
  [
    '460,0 960,0 960,221 936,263 958,191 959,164 931,143 924,96 916,102 895,135 912,92 941,53 908,85 889,122 860,195 822,247 834,214 837,145 832,173 821,197 775,244 804,200 814,177 820,147 816,116 795,83 792,71 781,68 760,53 758,59 717,44 675,39 613,39 707,16 645,21 566,39 510,65 468,100 445,119 446,109 459,90 454,75 471,75 492,50 497,41 495,23 482,8 482,26 476,37 474,14',
    '480,168 472,174 473,185 461,187 455,182 376,233 364,237 397,205 414,193 470,169',
  ],
  ['546,0 960,0 960,185 934,209 942,193 947,168 945,140 930,119 922,87 907,105 912,84 930,43 917,49 904,63 888,95 871,150 838,219 855,155 856,128 851,106 830,75 826,110 814,69 785,45 731,25 695,20 652,20 687,9 690,5 588,17 548,29 516,47 505,48 524,24'],
]

// La cinta roja de Persona 5 es un solo trazo que se va doblando: en cada doblez, sus dos bordes
// y el cuadro en que llega la punta. Lienzo de 364x205
const RIBBON: [frame: number, left: Point, right: Point][] = [
  [0, [279, 205], [245, 247]],
  [2.6, [7, 15], [1, 33]],
  [4.4, [-85, 43], [-54, 49]],
  [7, [13, 131], [58, 143]],
  [9.6, [-114, 155], [-163, 204]],
  [12.4, [-119, 16], [-138, 36]],
  [14.6, [-260, 40], [-244, 52]],
  [15.8, [-261, 83], [-235, 166]],
  [18.4, [-363, 86], [-385, 136]],
  [20.8, [-375, -16], [-405, -12]],
]
// La cámara la persigue: cuánto se corre el dibujo en cada cuadro
const CAMERA = [[0, 50], [2, 64], [4, 98], [7, 157], [9.6, 214], [12.4, 278], [14.6, 330], [18.4, 404], [21, 420], [45, 446]]

// En qué punto de la recta a-b se cruza con la recta c-d (1 = justo en b)
const meet = (a: Point, b: Point, c: Point, d: Point) => {
  const [x, y] = [d[0] - c[0], d[1] - c[1]]
  return ((c[0] - a[0]) * y - (c[1] - a[1]) * x) / ((b[0] - a[0]) * y - (b[1] - a[1]) * x)
}

// En segundos: la cinta corre, revienta, el manchón entra, tapa todo y se va deshilachando
const BOOM = 0.7
const FPS = 30
const ENTER = 1.28
const FULL = 1.4
const OPEN = 1.66
const HELD = 0.075

const polar = (angle: number, r: number): Point => [Math.cos(angle) * r, Math.sin(angle) * r]
const shape = (list: Point[]) => {
  const path = new Path2D()
  list.forEach((p) => path.lineTo(...p))
  path.closePath()
  return path
}
const star = () => shape(many(10, (i) => polar((i / 10) * TAU - TAU / 4, i % 2 ? 0.48 : 1)))
function glint() {
  const path = new Path2D()
  path.moveTo(1, 0)
  for (let i = 1; i <= 4; i++) path.quadraticCurveTo(...polar((i - 0.5) * (TAU / 4), 0.2), ...polar(i * (TAU / 4), 1))
  return path
}

// Un valle entre punta y punta
function spikes(list: string) {
  const tips = points(list)
  return shape(tips.flatMap(([x, y], i): Point[] => {
    const [nx, ny] = tips[(i + 1) % tips.length]
    return [[x, y], [(x + nx) * 0.32, (y + ny) * 0.32]]
  }))
}
const join = (shapes: Path2D[]) => {
  const path = new Path2D()
  shapes.forEach((one) => path.addPath(one))
  return path
}

export default function joker(ctx: Ctx, W: number, H: number): Scene {
  // En vertical la escena conserva su forma: va centrada a lo alto y la cámara la sigue a lo ancho
  const tall = H > W
  const [sceneW, sceneH] = tall ? [W * 1.82, W * 1.82 * 0.5625] : [W, H]
  const top = (H - sceneH) / 2
  // La cinta entra y sale por el borde de la pantalla, no por el de la escena
  const road = RIBBON.map((joint, i): (typeof RIBBON)[number] => {
    const near = RIBBON[i === 0 ? 1 : i - 1]
    if (!tall || (i && i < RIBBON.length - 1)) return joint
    const far = (a: Point, b: Point): Point => [mix(a[0], b[0], 2), mix(a[1], b[1], 2)]
    return [joint[0], far(near[1], joint[1]), far(near[2], joint[2])]
  })
  const [red, shine] = [star(), glint()]
  const drawings = CLOUDS.map(([frame, list]) => ({ frame, shape: join(list.map((one) => trace(points(one), true))) }))
  const [blast, burst] = [BLAST, BURST].map((list) => join(list.map((one) => shape(points(one)))))
  const tips = spikes(TIPS)
  const splash = SPLASH.map((drawing) => join(drawing.map((list) => trace(points(list)))))

  const put = (path: Path2D, x: number, y: number, s: number, angle: number, fill: string) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.scale(s, s)
    ctx.fillStyle = fill
    ctx.fill(path)
    ctx.restore()
  }

  // Las estrellas no se mueven con el manchón: es una trama fija que se ve a través de él
  const pattern = (() => {
    const s = Math.max(W, H) / 960
    const [w, h] = [96 * s, 108 * s]
    const tile = layer(w * 2, h * 2)
    const c = tile.getContext('2d') as Ctx
    c.scale(tile.width / 96, tile.height / 108)
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 96, 108)
    c.fillStyle = '#c1c1c1'
    for (const [x, y] of [[48, 29], [0, 83], [96, 83]]) {
      c.save()
      c.translate(x, y)
      c.scale(32, 32)
      c.fill(red)
      c.restore()
    }
    const fill = ctx.createPattern(tile, 'repeat')!
    fill.setTransform(new DOMMatrix().scale(w / tile.width, h / tile.height))
    return fill
  })()

  // En vertical entra solo una parte del ancho: la izquierda cuando llega, la derecha cuando se va
  const wide = tall ? H / 594 : W / 960
  const wipe = (shape: Path2D, shadow: Point, leaving = false) => {
    const frame = new DOMMatrix([wide, 0, 0, H / 540, leaving ? W - 960 * wide : 0, 0])
    for (const [dx, dy] of [shadow, [shadow[0] / 2, shadow[1] / 2]]) {
      const under = new Path2D()
      under.addPath(shape, new DOMMatrix([1, 0, 0, 1, dx, dy]).multiply(frame))
      ctx.fillStyle = '#000'
      ctx.fill(under)
    }
    const over = new Path2D()
    over.addPath(shape, frame)
    ctx.fillStyle = pattern
    ctx.fill(over)
  }

  const ribbon = (t: number) => {
    if (t >= FULL) return
    const f = t * FPS
    const k = CAMERA.findIndex(([frame]) => frame > f)
    const [[f0, x0], [f1, x1]] = [CAMERA[k - 1], CAMERA[k]]
    const shift = mix(x0, x1, (f - f0) / (f1 - f0))
    const pan = tall ? W * (f < 2.6 ? mix(-0.64, 0, f / 2.6) : mix(0, -0.126, clamp((f - 7) / 11))) : 0
    const place = ([x, y]: Point): Point => [((x + shift) / 364) * sceneW + pan, top + (y / 205) * sceneH]
    const joints = road.map(([frame, left, right]) => ({ frame, left: place(left), right: place(right) }))
    const next = joints.findIndex(({ frame }) => frame > f)
    const done = joints.slice(0, next < 0 ? undefined : next)
    if (next > 0) {
      const [a, b] = [joints[next - 1], joints[next]]
      const [dx, dy] = [b.left[0] + b.right[0] - a.left[0] - a.right[0], b.left[1] + b.right[1] - a.left[1] - a.right[1]]
      const along = ([x, y]: Point) => x * dx + y * dy
      // La punta va cortada recta: los dos bordes llegan a la misma altura del tramo
      const front = mix(Math.max(along(a.left), along(a.right)), Math.max(along(b.left), along(b.right)), (f - a.frame) / (b.frame - a.frame))
      const c = joints[next + 1]
      const reach = (side: 'left' | 'right'): Point => {
        const [from, to] = [a[side], b[side]]
        const outer = side === 'left' ? 'right' : 'left'
        // En un doblez, el borde de adentro sigue derecho hasta tocar el de afuera del tramo que viene
        const limit = c && along(to) < along(b[outer]) ? meet(from, to, b[outer], c[outer]) : 1
        const u = Math.min(limit, Math.max(0, (front - along(from)) / (along(to) - along(from))))
        return [mix(from[0], to[0], u), mix(from[1], to[1], u)]
      }
      done.push({ frame: f, left: reach('left'), right: reach('right') })
    }
    // Todo en una sola figura: ida por un borde y vuelta por el otro
    const line = shape([...done.map(({ left }) => left), ...done.reverse().map(({ right }) => right)])
    const drop = Math.max(W, H) * 0.0075
    put(line, drop, drop, 1, 0, '#000')
    put(line, 0, 0, 1, 0, '#fb1705')
  }

  // La tinta va toda debajo: así los bordes de una nube nunca pisan a la de al lado
  const inked = (path: Path2D, width: number, fill: string) => {
    ctx.lineJoin = 'round'
    ctx.lineWidth = width
    ctx.strokeStyle = ctx.fillStyle = '#000'
    ctx.stroke(path)
    ctx.save()
    ctx.translate(2, 2)
    ctx.stroke(path)
    ctx.restore()
    ctx.fillStyle = fill
    ctx.fill(path)
  }

  const explosion = (t: number) => {
    const f = Math.floor((t - BOOM) * FPS + 0.01)
    if (f < 0 || t > FULL) return
    ctx.save()
    const s = Math.max(sceneW / 960, sceneH / 540)
    ctx.translate(tall ? W * -0.126 : 0, H / 2)
    ctx.scale(s, s)
    ctx.translate(0, -270)

    const big = at(BIG, f)
    if (big) {
      put(tips, big[1], big[2], big[3], 0, '#000')
      put(blast, big[1], big[2], big[3], 0, '#8b898c')
    }
    const small = at(SMALL, f)
    if (small) {
      ctx.save()
      ctx.translate(small[1], small[2])
      ctx.scale(small[3], small[3])
      ctx.fillStyle = ctx.strokeStyle = '#000'
      ctx.beginPath()
      ctx.arc(0, 0, 78, 0, TAU)
      ctx.fill()
      ctx.lineWidth = 18
      ctx.lineJoin = 'miter'
      ctx.miterLimit = 14
      ctx.stroke(burst)
      ctx.fillStyle = '#8b898c'
      ctx.fill(burst)
      ctx.restore()
    }

    const now = drawings.filter(({ frame }) => frame <= f).pop()
    if (now && f < 18) inked(now.shape, 22, '#fff')

    for (const keys of GLINTS) {
      const p = at(keys, f)
      if (!p) continue
      put(shine, p[1] + p[3] * 0.1, p[2] + p[3] * 0.18, p[3] * 1.12, 0.12, '#1a1a1a')
      put(shine, p[1], p[2], p[3], 0.12, '#fff')
    }
    for (const keys of STARS) {
      const p = at(keys, f)
      if (!p) continue
      for (const d of [0.32, 0.2, 0.08]) put(red, p[1] + p[3] * d * 0.8, p[2] + p[3] * d, p[3] * 1.12, 0.22, '#140203')
      put(red, p[1], p[2], p[3] * 1.38, 0.22, '#140203')
      put(red, p[1], p[2], p[3], 0.22, '#fb1c12')
    }
    ctx.restore()
  }

  const draw = (t: number) => {
    ribbon(t)
    explosion(t)
    const u = Math.max(W, H) / 960
    if (t >= FULL && t < OPEN) {
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, W, H)
    } else if (t >= ENTER && t < FULL) wipe(splash[t < (ENTER + FULL) / 2 ? 0 : 1], [34 * u, 6 * u])
    else if (t >= OPEN) {
      const n = 2 + Math.floor((t - OPEN) / HELD)
      if (splash[n]) wipe(splash[n], [13 * u, 19 * u], true)
    }
  }
  return { draw, still: [FULL, OPEN], end: OPEN + HELD * (SPLASH.length - 2) }
}
