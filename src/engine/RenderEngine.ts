import { hexToHsl } from './color'
import { createFlowNoise } from './noise'
import type { AudioBands } from './types'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  maxAge: number
  size: number
  hue: number
  sat: number
  light: number
}

interface PulseRing {
  x: number
  y: number
  age: number
}

const MAX_FLOW_PARTICLES = 1500
const MAX_SPARK_PARTICLES = 400

const FLOW_BASE_SPEED = 46
const SPARK_BASE_SPEED = 78

const HUE_SHIFT_RANGE = 20 // total degrees of "breathing" swing driven by mid energy
const HUE_JITTER = 8 // per-particle variance so a shared palette color still reads as organic
const SPARK_LIGHT_BOOST = 18 // sparks read as brighter highlights, not just smaller dots

const PULSE_RING_MAX_AGE = 1.1 // seconds
const PULSE_RING_EXPANSION_SPEED = 420 // px/sec radius growth
const BEAT_BURST_PARTICLE_COUNT = 32

const TWO_PI = Math.PI * 2

/**
 * Noise-driven flow-field particle system.
 *
 * - Bass shapes the field's spatial scale and turbulence.
 * - Amplitude scales overall particle speed and the bulk "flow" spawn density.
 * - Mid shifts particle hue.
 * - Treble spawns a second tier of short-lived, brighter "spark" particles
 *   for fine detail.
 * - A detected beat (spectral-flux onset, see SoundEngine) spawns an
 *   expanding pulse ring plus a burst of extra spark particles, and briefly
 *   boosts overall glow.
 * - Particle colors are sampled from a curated palette (set via setPalette),
 *   not the full hue spectrum.
 *
 * Particles leave additive trails (translucent fill instead of a hard clear,
 * plus `globalCompositeOperation: "lighter"`) so the piece accumulates a
 * luminous visual memory of the sound instead of resetting every frame.
 */
export class RenderEngine {
  private flowParticles: Particle[] = []
  private sparkParticles: Particle[] = []
  private pulseRings: PulseRing[] = []
  private width = 0
  private height = 0
  private time = 0
  private readonly noise3D = createFlowNoise()
  private paletteHsl: { h: number; s: number; l: number }[]
  private readonly maxFlowParticles: number
  private readonly maxSparkParticles: number
  private readonly particleBudgetScale: number
  private previousBeatPulse = 0

  /** @param particleBudgetScale Scales pool sizes down for weaker devices (see deviceTier.ts). */
  constructor(initialPalette: string[], particleBudgetScale = 1) {
    this.paletteHsl = initialPalette.map(hexToHsl)
    this.particleBudgetScale = particleBudgetScale
    this.maxFlowParticles = Math.round(MAX_FLOW_PARTICLES * particleBudgetScale)
    this.maxSparkParticles = Math.round(MAX_SPARK_PARTICLES * particleBudgetScale)
  }

  /** Swaps the active palette. Existing particles keep their color until they
   * age out naturally, so the piece transitions into the new palette gradually. */
  setPalette(colors: string[]): void {
    this.paletteHsl = colors.map(hexToHsl)
  }

  resize(width: number, height: number): void {
    this.width = width
    this.height = height
  }

  update(bands: AudioBands, dt: number): void {
    if (this.width === 0 || this.height === 0) return
    this.time += dt

    const flowTarget = Math.round(this.maxFlowParticles * (0.15 + 0.85 * bands.amplitude))
    const sparkTarget = Math.round(this.maxSparkParticles * bands.treble)
    this.resizePool(this.flowParticles, flowTarget, false)
    this.resizePool(this.sparkParticles, sparkTarget, true)

    // Bass reshapes the field itself: louder low end -> tighter, more chaotic swirls.
    const noiseScale = lerp(0.0012, 0.0035, bands.bass)
    const turbulence = lerp(0.6, 2.4, bands.bass)
    const speedScale = 1 + bands.amplitude * 5

    this.advance(this.flowParticles, false, noiseScale, turbulence, speedScale, dt)
    this.advance(this.sparkParticles, true, noiseScale, turbulence, speedScale, dt)

    // beatPulse only ever increases at the exact instant of a fresh detection
    // (it's strictly decaying otherwise), so this is a robust rising-edge
    // trigger with no magic threshold to tune.
    if (bands.beatPulse > this.previousBeatPulse) {
      this.triggerBeat()
    }
    this.previousBeatPulse = bands.beatPulse

    for (const ring of this.pulseRings) ring.age += dt
    this.pulseRings = this.pulseRings.filter((ring) => ring.age < PULSE_RING_MAX_AGE)
  }

  draw(ctx: CanvasRenderingContext2D, bands: AudioBands): void {
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = 'rgba(5, 5, 10, 0.18)'
    ctx.fillRect(0, 0, this.width, this.height)

    ctx.globalCompositeOperation = 'lighter'

    const midShift = (bands.mid - 0.5) * HUE_SHIFT_RANGE
    const beatBoost = 1 + bands.beatPulse * 0.4
    const flowGlow = (1 + bands.amplitude * 2.2) * beatBoost
    const flowAlphaBase = 0.25 + bands.amplitude * 0.4

    for (const p of this.flowParticles) {
      const lifeRatio = Math.max(0, 1 - p.age / p.maxAge)
      ctx.fillStyle = `hsla(${p.hue + midShift}, ${p.sat}%, ${p.light}%, ${lifeRatio * flowAlphaBase})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * flowGlow, 0, TWO_PI)
      ctx.fill()
    }

    const sparkGlow = (1 + bands.treble * 1.8) * beatBoost
    const sparkAlphaBase = 0.4 + bands.treble * 0.5

    for (const p of this.sparkParticles) {
      const lifeRatio = Math.max(0, 1 - p.age / p.maxAge)
      const light = Math.min(95, p.light + SPARK_LIGHT_BOOST)
      ctx.fillStyle = `hsla(${p.hue + midShift}, ${p.sat}%, ${light}%, ${lifeRatio * sparkAlphaBase})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * sparkGlow, 0, TWO_PI)
      ctx.fill()
    }

    const ringHue = (this.paletteHsl[0]?.h ?? 0) + midShift
    for (const ring of this.pulseRings) {
      const lifeRatio = 1 - ring.age / PULSE_RING_MAX_AGE
      const radius = ring.age * PULSE_RING_EXPANSION_SPEED
      ctx.strokeStyle = `hsla(${ringHue}, 80%, 75%, ${lifeRatio * 0.5})`
      ctx.lineWidth = 2 + lifeRatio * 3
      ctx.beginPath()
      ctx.arc(ring.x, ring.y, radius, 0, TWO_PI)
      ctx.stroke()
    }

    ctx.globalCompositeOperation = 'source-over'
  }

  private triggerBeat(): void {
    this.pulseRings.push({ x: this.width / 2, y: this.height / 2, age: 0 })

    const burstCount = Math.round(BEAT_BURST_PARTICLE_COUNT * this.particleBudgetScale)
    for (let i = 0; i < burstCount; i++) {
      this.sparkParticles.push(this.spawn(true))
    }
  }

  private resizePool(pool: Particle[], target: number, isSpark: boolean): void {
    while (pool.length < target) pool.push(this.spawn(isSpark))
    if (pool.length > target) pool.length = target
  }

  private advance(
    pool: Particle[],
    isSpark: boolean,
    noiseScale: number,
    turbulence: number,
    speedScale: number,
    dt: number,
  ): void {
    const baseSpeed = isSpark ? SPARK_BASE_SPEED : FLOW_BASE_SPEED
    // How quickly velocity catches up to the flow field's direction — sparks
    // dart more responsively, flow particles carry smoother momentum.
    const followRate = isSpark ? 6 : 3
    const lerpFactor = 1 - Math.exp(-dt * followRate)

    for (let i = 0; i < pool.length; i++) {
      const p = pool[i]
      p.age += dt

      if (p.age > p.maxAge) {
        pool[i] = this.spawn(isSpark)
        continue
      }

      const angle =
        this.noise3D(p.x * noiseScale, p.y * noiseScale, this.time * 0.05) * TWO_PI * turbulence
      const targetVx = Math.cos(angle) * baseSpeed * speedScale
      const targetVy = Math.sin(angle) * baseSpeed * speedScale
      p.vx += (targetVx - p.vx) * lerpFactor
      p.vy += (targetVy - p.vy) * lerpFactor

      p.x += p.vx * dt
      p.y += p.vy * dt

      if (p.x < 0) p.x += this.width
      if (p.x > this.width) p.x -= this.width
      if (p.y < 0) p.y += this.height
      if (p.y > this.height) p.y -= this.height
    }
  }

  private spawn(isSpark: boolean): Particle {
    const angle = Math.random() * TWO_PI
    const baseSpeed = isSpark ? SPARK_BASE_SPEED : FLOW_BASE_SPEED
    const color = this.samplePaletteColor()
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: Math.cos(angle) * baseSpeed * 0.3,
      vy: Math.sin(angle) * baseSpeed * 0.3,
      age: 0,
      maxAge: isSpark ? 0.6 + Math.random() * 0.8 : 4 + Math.random() * 4,
      size: isSpark ? 0.8 + Math.random() * 1.2 : 1.5 + Math.random() * 2,
      hue: color.h + (Math.random() - 0.5) * HUE_JITTER,
      sat: clamp(color.s + (Math.random() - 0.5) * 10, 20, 100),
      light: clamp(color.l + (Math.random() - 0.5) * 12, 15, 90),
    }
  }

  private samplePaletteColor(): { h: number; s: number; l: number } {
    const palette = this.paletteHsl
    return palette[Math.floor(Math.random() * palette.length)]
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
