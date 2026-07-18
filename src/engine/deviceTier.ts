/**
 * Cheap heuristic for scaling particle counts and pixel density down on
 * weaker devices (touch + low core count and/or small viewport) so the
 * piece stays close to 60fps instead of dropping frames on a phone.
 */
export function getParticleBudgetScale(): number {
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const lowCoreCount = (navigator.hardwareConcurrency ?? 8) <= 4
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) < 700

  if (coarsePointer && (lowCoreCount || smallViewport)) return 0.45
  if (coarsePointer || lowCoreCount) return 0.7
  return 1
}

/** Slightly lower DPR cap on touch devices — same visual weight, less fill-rate cost. */
export function getMaxDevicePixelRatio(): number {
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false
  return coarsePointer ? 1.5 : 2
}
