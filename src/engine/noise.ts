import { createNoise3D, type NoiseFunction3D } from 'simplex-noise'

/**
 * A 3D simplex noise field sampled as (x, y, time) to drive the flow field.
 * Each call gets a fresh random seed so every session paints differently.
 */
export function createFlowNoise(): NoiseFunction3D {
  return createNoise3D()
}
