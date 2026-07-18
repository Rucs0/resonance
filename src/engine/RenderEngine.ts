import type { AudioBands } from './types'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  maxAge: number
  size: number
}

const MAX_PARTICLES = 1800
// Baseline drift speed so a silent room still idles gently instead of freezing.
const IDLE_SPEED = 6
const PARTICLE_COLOR = '190, 180, 255'

/**
 * Amplitude-reactive particle pool. This is the pre-flow-field baseline:
 * particles random-walk and their spawn density / speed track amplitude.
 * The noise-driven flow field and frequency-band color mapping land next.
 */
export class RenderEngine {
  private particles: Particle[] = []
  private width = 0
  private height = 0

  resize(width: number, height: number): void {
    this.width = width
    this.height = height
  }

  update(bands: AudioBands, dt: number): void {
    if (this.width === 0 || this.height === 0) return

    const targetCount = Math.round(MAX_PARTICLES * (0.15 + 0.85 * bands.amplitude))
    while (this.particles.length < targetCount) {
      this.particles.push(this.spawn())
    }
    if (this.particles.length > targetCount) {
      this.particles.length = targetCount
    }

    const speedScale = 1 + bands.amplitude * 6

    for (const p of this.particles) {
      p.age += dt
      p.x += p.vx * speedScale * dt
      p.y += p.vy * speedScale * dt

      p.vx += (Math.random() - 0.5) * 4 * dt
      p.vy += (Math.random() - 0.5) * 4 * dt

      if (p.x < 0) p.x += this.width
      if (p.x > this.width) p.x -= this.width
      if (p.y < 0) p.y += this.height
      if (p.y > this.height) p.y -= this.height
    }

    for (let i = 0; i < this.particles.length; i++) {
      if (this.particles[i].age > this.particles[i].maxAge) {
        this.particles[i] = this.spawn()
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, bands: AudioBands): void {
    // Translucent fill instead of a hard clear — trails accumulate into the
    // piece's visual "memory" of the sound instead of resetting every frame.
    ctx.fillStyle = 'rgba(5, 5, 10, 0.18)'
    ctx.fillRect(0, 0, this.width, this.height)

    const glowSize = 1 + bands.amplitude * 2.5

    for (const p of this.particles) {
      const lifeRatio = Math.max(0, 1 - p.age / p.maxAge)
      const alpha = lifeRatio * (0.3 + bands.amplitude * 0.5)
      ctx.beginPath()
      ctx.fillStyle = `rgba(${PARTICLE_COLOR}, ${alpha})`
      ctx.arc(p.x, p.y, p.size * glowSize, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  private spawn(): Particle {
    const angle = Math.random() * Math.PI * 2
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: Math.cos(angle) * IDLE_SPEED,
      vy: Math.sin(angle) * IDLE_SPEED,
      age: 0,
      maxAge: 4 + Math.random() * 4,
      size: 1.5 + Math.random() * 2,
    }
  }
}
