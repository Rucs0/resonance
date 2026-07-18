import { motion } from 'framer-motion'

interface LandingProps {
  onBegin: () => void
}

export function Landing({ onBegin }: LandingProps) {
  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
    >
      <motion.h1
        className="font-display text-6xl font-light tracking-tight text-white sm:text-7xl"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.2, ease: 'easeOut' }}
      >
        Resonance
      </motion.h1>

      <motion.p
        className="mt-6 max-w-md font-display text-lg text-white/60 italic"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.5, ease: 'easeOut' }}
      >
        Every sound leaves a trace, if something is listening.
      </motion.p>

      <motion.p
        className="mt-4 max-w-sm font-sans text-sm leading-relaxed text-white/50"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.7, ease: 'easeOut' }}
      >
        You don't draw here — you paint with sound. Speak, sing, or play
        something, and watch it become a living, one-of-a-kind piece of art.
      </motion.p>

      <motion.button
        type="button"
        onClick={onBegin}
        className="mt-10 rounded-full border border-white/30 px-8 py-3 font-sans text-sm tracking-widest text-white/90 uppercase transition hover:border-white/70 hover:bg-white/10"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.9, ease: 'easeOut' }}
      >
        Begin
      </motion.button>
    </motion.div>
  )
}
