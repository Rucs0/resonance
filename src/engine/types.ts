/** Normalized (0–1) energy readings derived from the current audio frame. */
export interface AudioBands {
  bass: number
  mid: number
  treble: number
  /** Overall RMS amplitude — drives global motion energy and idle detection. */
  amplitude: number
  /** 0 normally, jumps to 1 the instant a beat/onset is detected, then decays. */
  beatPulse: number
}

/** Scales all bands by a user-controlled sensitivity factor, clamped back to 0–1. */
export function applySensitivity(bands: AudioBands, sensitivity: number): AudioBands {
  const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
  return {
    bass: clamp01(bands.bass * sensitivity),
    mid: clamp01(bands.mid * sensitivity),
    treble: clamp01(bands.treble * sensitivity),
    amplitude: clamp01(bands.amplitude * sensitivity),
    beatPulse: clamp01(bands.beatPulse * sensitivity),
  }
}
