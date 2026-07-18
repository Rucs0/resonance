import { AnimatePresence, motion } from 'framer-motion'

interface AboutOverlayProps {
  open: boolean
  onClose: () => void
}

export function AboutOverlay({ open, onClose }: AboutOverlayProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="max-w-md rounded-2xl border border-white/10 bg-[#0a0a12] p-8 text-left"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="font-display text-2xl font-light text-white/90">About Resonance</h2>
            <p className="mt-4 font-sans text-sm leading-relaxed text-white/70">
              Resonance listens to a voice, a song, or the ambience of a room and turns its
              live frequency content into an evolving abstract composition. Bass shapes the
              turbulence of a generative flow field, mid tones shift its color, and treble
              seeds fine bright detail — the canvas doesn't just react frame to frame, it
              accumulates a visual memory of the sound, so the finished piece is a
              one-of-a-kind portrait of a specific span of time.
            </p>
            <p className="mt-4 font-sans text-sm leading-relaxed text-white/70">
              This artwork is generated in real time from live audio signal processing
              driving a generative particle system — it could not exist without technology.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 font-sans text-xs tracking-wide text-white/60 transition hover:text-white"
            >
              Close
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
