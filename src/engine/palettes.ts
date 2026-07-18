export interface Palette {
  name: string
  /** Curated hex swatches particles sample their color from. */
  colors: string[]
}

// Each palette stays within a related hue family rather than spanning the
// full spectrum, so the result reads as an intentional, gallery-ready piece
// instead of a rainbow gradient test.
export const PALETTES: Palette[] = [
  {
    name: 'Aurora',
    colors: ['#0ea5a0', '#22d3ee', '#38bdf8', '#818cf8', '#a78bfa'],
  },
  {
    name: 'Ember',
    colors: ['#7c2d12', '#c2410c', '#f97316', '#fb923c', '#fde68a'],
  },
  {
    name: 'Tide',
    colors: ['#0c1445', '#1e3a5f', '#2563eb', '#0891b2', '#67e8f9'],
  },
  {
    name: 'Nocturne',
    colors: ['#1e1b4b', '#4c1d95', '#7c3aed', '#c026d3', '#e879f9'],
  },
  {
    name: 'Bloom',
    colors: ['#831843', '#be185d', '#ec4899', '#f472b6', '#fbcfe8'],
  },
]

export const DEFAULT_PALETTE = PALETTES[0]
