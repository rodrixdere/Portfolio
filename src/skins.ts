import type { Shape } from './components/ParticleCanvas'

// Las caras de la página. La original no tiene palabra: es la que se ve al entrar
export const SKINS = {
  base: { figure: 'hands', tint: null, words: [] },
  joker: { figure: 'stars', tint: null, words: ['joker', 'comodin', 'comodín'] },
  soul: { figure: 'sun', tint: [255, 200, 30], words: ['soul', 'alma'] },
  luffy: { figure: 'nika', tint: null, words: ['luffy', 'nika'] },
} as const satisfies Record<string, { figure: Shape; tint: readonly number[] | null; words: readonly string[] }>

export type Skin = keyof typeof SKINS
export type Secret = Exclude<Skin, 'base'>
export const SECRETS: Secret[] = ['joker', 'soul', 'luffy']

// Borde superior de cada cara, de 0 (arriba) a 1 (abajo): recto, diagonal, dientes y olas
type Profile = [x: number, y: number][]
const teeth = (n: number): Profile => Array.from({ length: n * 2 + 1 }, (_, i) => [i / (n * 2), i % 2 ? 0 : 1])
// Oleaje: dos ondas largas y una corta que no coinciden, así ninguna cresta sale igual
const waves = (n: number, phase = 0): Profile =>
  Array.from({ length: 97 }, (_, i) => {
    const a = (i / 96) * n * 2 * Math.PI + phase
    return [i / 96, 0.5 + 0.27 * Math.sin(a) + 0.15 * Math.sin(a * 0.57 + 1.3) + 0.08 * Math.sin(a * 1.9 + 0.6)]
  })

const EDGES: Record<Skin, { left: Profile; right: Profile; bar: Profile }> = {
  base: { left: [[0, 0], [1, 0]], right: [[0, 0], [1, 0]], bar: [[0, 0], [1, 0]] },
  joker: { left: [[0, 1], [1, 0]], right: [[0, 0], [1, 1]], bar: [[0, 0], [1, 1]] },
  soul: { left: teeth(9), right: teeth(9), bar: teeth(26) },
  luffy: { left: waves(2.5), right: waves(2.5, 2.4), bar: waves(5) },
}

function polygon(profile: Profile, height: string, offset = '0px') {
  const top = profile.map(([x, y]) => `${(x * 100).toFixed(2)}% calc(${offset} + ${height} * ${y.toFixed(3)})`)
  return `polygon(${top.join(', ')}, 100% 100%, 0 100%)`
}

export function applySkin(skin: Skin) {
  const root = document.documentElement
  const { left, right, bar } = EDGES[skin]
  root.dataset.skin = skin
  const shapes = {
    '--edge-left': polygon(left, 'var(--cut)'),
    '--edge-left-in': polygon(left, 'var(--cut)', 'var(--edge)'),
    '--edge-right': polygon(right, 'var(--cut)'),
    '--edge-right-in': polygon(right, 'var(--cut)', 'var(--edge)'),
    '--edge-bar': polygon(bar, 'var(--tilt)'),
  }
  for (const [name, value] of Object.entries(shapes)) root.style.setProperty(name, value)
}
