import { createDemoSource } from './demoSynth'
import type { AudioBands } from './types'

const FFT_SIZE = 2048

// Perceptual band edges in Hz used to slice the FFT bins into bass/mid/treble.
const BASS_MAX_HZ = 250
const MID_MAX_HZ = 4000

export type SoundEngineStatus = 'idle' | 'starting' | 'running' | 'error'
export type SoundSource = 'mic' | 'file' | 'demo'

/**
 * Wraps a Web Audio AudioContext + AnalyserNode and exposes per-frame
 * frequency-band energies. Three input sources are supported: a live
 * microphone, an uploaded audio file, and a procedurally generated demo
 * track — the latter two are audible through the speakers, the mic is not
 * (to avoid feedback), and only one source is ever connected at a time.
 */
export class SoundEngine {
  status: SoundEngineStatus = 'idle'
  source: SoundSource | null = null

  private audioContext: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private sourceNode: AudioNode | null = null
  private stream: MediaStream | null = null
  private audioEl: HTMLAudioElement | null = null
  private audioObjectUrl: string | null = null
  private demoStop: (() => void) | null = null
  private freqData: Uint8Array<ArrayBuffer> = new Uint8Array(0)
  private timeData: Uint8Array<ArrayBuffer> = new Uint8Array(0)

  async startMic(): Promise<void> {
    this.status = 'starting'
    try {
      // Call-optimized processing (echo cancellation, noise suppression, auto
      // gain) would flatten the dynamics of music or room ambience — turn it
      // off so quiet and loud moments both come through to the visuals.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      this.stream = stream
      this.setupContext()
      await this.audioContext!.resume()
      const node = this.audioContext!.createMediaStreamSource(stream)
      node.connect(this.analyser!)
      this.sourceNode = node
      this.source = 'mic'
      this.status = 'running'
    } catch (err) {
      this.status = 'error'
      throw err
    }
  }

  async startFile(file: File): Promise<void> {
    this.status = 'starting'
    try {
      this.setupContext()
      await this.audioContext!.resume()

      const objectUrl = URL.createObjectURL(file)
      const audioEl = new Audio(objectUrl)
      audioEl.loop = true

      const node = this.audioContext!.createMediaElementSource(audioEl)
      node.connect(this.analyser!)
      this.analyser!.connect(this.audioContext!.destination)
      await audioEl.play()

      this.audioObjectUrl = objectUrl
      this.audioEl = audioEl
      this.sourceNode = node
      this.source = 'file'
      this.status = 'running'
    } catch (err) {
      this.status = 'error'
      throw err
    }
  }

  async startDemo(): Promise<void> {
    this.status = 'starting'
    try {
      this.setupContext()
      await this.audioContext!.resume()

      const { output, stop } = createDemoSource(this.audioContext!)
      output.connect(this.analyser!)
      this.analyser!.connect(this.audioContext!.destination)

      this.demoStop = stop
      this.sourceNode = output
      this.source = 'demo'
      this.status = 'running'
    } catch (err) {
      this.status = 'error'
      throw err
    }
  }

  private setupContext(): void {
    if (this.audioContext) return
    const audioContext = new AudioContext()
    const analyser = audioContext.createAnalyser()
    analyser.fftSize = FFT_SIZE
    analyser.smoothingTimeConstant = 0.8
    this.audioContext = audioContext
    this.analyser = analyser
    this.freqData = new Uint8Array(analyser.frequencyBinCount)
    this.timeData = new Uint8Array(analyser.frequencyBinCount)
  }

  /** Reads the current frame and returns normalized band energies. */
  getBands(): AudioBands {
    if (!this.analyser || !this.audioContext || this.status !== 'running') {
      return { bass: 0, mid: 0, treble: 0, amplitude: 0 }
    }

    this.analyser.getByteFrequencyData(this.freqData)
    this.analyser.getByteTimeDomainData(this.timeData)

    const nyquist = this.audioContext.sampleRate / 2
    const binHz = nyquist / this.freqData.length

    const bassEndBin = Math.max(1, Math.round(BASS_MAX_HZ / binHz))
    const midEndBin = Math.max(bassEndBin + 1, Math.round(MID_MAX_HZ / binHz))

    const bass = averageRange(this.freqData, 0, bassEndBin) / 255
    const mid = averageRange(this.freqData, bassEndBin, midEndBin) / 255
    const treble = averageRange(this.freqData, midEndBin, this.freqData.length) / 255

    let sumSquares = 0
    for (let i = 0; i < this.timeData.length; i++) {
      const sample = (this.timeData[i] - 128) / 128
      sumSquares += sample * sample
    }
    const rms = Math.sqrt(sumSquares / this.timeData.length)

    return {
      bass,
      mid,
      treble,
      amplitude: Math.min(1, rms * 1.6),
    }
  }

  stop(): void {
    this.sourceNode?.disconnect()
    this.analyser?.disconnect()

    this.demoStop?.()
    this.demoStop = null

    if (this.audioEl) {
      this.audioEl.pause()
      this.audioEl.src = ''
      this.audioEl = null
    }
    if (this.audioObjectUrl) {
      URL.revokeObjectURL(this.audioObjectUrl)
      this.audioObjectUrl = null
    }

    for (const track of this.stream?.getTracks() ?? []) {
      track.stop()
    }
    this.stream = null

    if (this.audioContext && this.audioContext.state !== 'closed') {
      void this.audioContext.close()
    }
    this.audioContext = null
    this.analyser = null
    this.sourceNode = null
    this.source = null
    this.status = 'idle'
  }
}

function averageRange(data: Uint8Array, start: number, end: number): number {
  let sum = 0
  const count = Math.max(1, end - start)
  for (let i = start; i < end; i++) sum += data[i]
  return sum / count
}
