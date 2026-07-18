/** Normalized (0–1) energy readings derived from the current audio frame. */
export interface AudioBands {
  bass: number
  mid: number
  treble: number
  /** Overall RMS amplitude — drives global motion energy and idle detection. */
  amplitude: number
}
