import { motion } from 'framer-motion'
import { useRef, useState } from 'react'
import type { SoundEngine } from '../engine/SoundEngine'

interface PermissionStepProps {
  soundEngine: SoundEngine
  onReady: () => void
}

type RequestState = 'idle' | 'requesting' | 'mic-denied' | 'source-error'

/**
 * Requests the microphone, and offers an upload / procedurally generated
 * demo-track fallback so the experience still works without one — this
 * matters most for judges quickly trying the project without a mic handy.
 */
export function PermissionStep({ soundEngine, onReady }: PermissionStepProps) {
  const [state, setState] = useState<RequestState>('idle')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleMic = async () => {
    setState('requesting')
    try {
      await soundEngine.startMic()
      onReady()
    } catch {
      setState('mic-denied')
    }
  }

  const handleDemo = async () => {
    setState('requesting')
    try {
      await soundEngine.startDemo()
      onReady()
    } catch {
      setState('source-error')
    }
  }

  const handleFilePick = () => fileInputRef.current?.click()

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setState('requesting')
    try {
      await soundEngine.startFile(file)
      onReady()
    } catch {
      setState('source-error')
    }
  }

  const isRequesting = state === 'requesting'

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <h2 className="font-display text-3xl font-light text-white/90">Let Resonance listen</h2>
      <p className="mt-4 max-w-sm font-sans text-sm leading-relaxed text-white/60">
        Resonance reads live sound to drive the canvas — nothing is recorded,
        stored, or sent anywhere.
      </p>

      <button
        type="button"
        onClick={handleMic}
        disabled={isRequesting}
        className="mt-8 rounded-full border border-white/30 px-8 py-3 font-sans text-sm tracking-widest text-white/90 uppercase transition hover:border-white/70 hover:bg-white/10 disabled:opacity-50"
      >
        {isRequesting ? 'Requesting…' : 'Allow Microphone'}
      </button>

      {state === 'mic-denied' && (
        <p className="mt-3 max-w-xs font-sans text-xs text-white/50">
          No microphone access — no problem, try one of the options below instead.
        </p>
      )}

      <div className="mt-9 flex flex-col items-center gap-3">
        <div className="flex items-center gap-3 text-xs tracking-wide text-white/30">
          <span className="h-px w-8 bg-white/15" />
          or
          <span className="h-px w-8 bg-white/15" />
        </div>

        <button
          type="button"
          onClick={handleDemo}
          disabled={isRequesting}
          className="font-sans text-sm text-white/70 underline underline-offset-4 transition hover:text-white disabled:opacity-50"
        >
          Try the demo track
        </button>

        <button
          type="button"
          onClick={handleFilePick}
          disabled={isRequesting}
          className="font-sans text-sm text-white/70 underline underline-offset-4 transition hover:text-white disabled:opacity-50"
        >
          Upload an audio file
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {state === 'source-error' && (
          <p className="max-w-xs font-sans text-xs text-white/50">
            Something went wrong starting audio. Please try a different option.
          </p>
        )}
      </div>
    </motion.div>
  )
}
