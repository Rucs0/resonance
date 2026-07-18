export interface DemoSource {
  /** Connect this into the analyser to drive the visuals from the synth. */
  output: AudioNode
  stop: () => void
}

const ROOT_HZ = 110 // A2
// Interval ratios (major pentatonic) so plucks always sound consonant against the pad.
const PENTATONIC_RATIOS = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]

/**
 * A small generative ambient patch used as the no-mic-required demo track:
 * a slowly filtered pad drone (steady bass/mid energy), periodic sub-bass
 * pulses (bass transients), and randomized pentatonic plucks (mid/treble
 * sparkle) — entirely synthesized, so the fallback needs no bundled audio
 * file and carries no licensing risk.
 */
export function createDemoSource(audioContext: AudioContext): DemoSource {
  const master = audioContext.createGain()
  master.gain.value = 0.5

  const padGain = audioContext.createGain()
  padGain.gain.value = 0.35
  const filter = audioContext.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 800
  filter.Q.value = 0.7
  filter.connect(padGain)
  padGain.connect(master)

  const padOscillators = [0, 6, -5].map((detune) => {
    const osc = audioContext.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = ROOT_HZ
    osc.detune.value = detune
    osc.connect(filter)
    osc.start()
    return osc
  })

  // Slow LFO on the filter cutoff gives the pad a gentle "breathing" motion.
  const lfo = audioContext.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.value = 0.08
  const lfoGain = audioContext.createGain()
  lfoGain.gain.value = 500
  lfo.connect(lfoGain)
  lfoGain.connect(filter.frequency)
  lfo.start()

  const subOsc = audioContext.createOscillator()
  subOsc.type = 'sine'
  subOsc.frequency.value = ROOT_HZ / 2
  const subGain = audioContext.createGain()
  subGain.gain.value = 0
  subOsc.connect(subGain)
  subGain.connect(master)
  subOsc.start()

  let stopped = false
  const timeouts: number[] = []

  const scheduleSubPulse = () => {
    if (stopped) return
    const now = audioContext.currentTime
    subGain.gain.cancelScheduledValues(now)
    subGain.gain.setValueAtTime(subGain.gain.value, now)
    subGain.gain.linearRampToValueAtTime(0.4, now + 0.05)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9)
    timeouts.push(window.setTimeout(scheduleSubPulse, 900 + Math.random() * 600))
  }
  scheduleSubPulse()

  const scheduleArpeggio = () => {
    if (stopped) return
    const now = audioContext.currentTime
    const ratio = PENTATONIC_RATIOS[Math.floor(Math.random() * PENTATONIC_RATIOS.length)]
    const octave = Math.random() < 0.5 ? 2 : 4
    const freq = ROOT_HZ * ratio * octave

    const osc = audioContext.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = freq
    const gain = audioContext.createGain()
    gain.gain.value = 0
    osc.connect(gain)
    gain.connect(master)

    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.25, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5)
    osc.start(now)
    osc.stop(now + 0.55)

    timeouts.push(window.setTimeout(scheduleArpeggio, 260 + Math.random() * 380))
  }
  scheduleArpeggio()

  const stop = () => {
    stopped = true
    for (const id of timeouts) window.clearTimeout(id)
    for (const osc of padOscillators) osc.stop()
    lfo.stop()
    subOsc.stop()
  }

  return { output: master, stop }
}
