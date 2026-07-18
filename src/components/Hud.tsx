import { motion } from 'framer-motion'
import type { Palette } from '../engine/palettes'

interface HudProps {
  visible: boolean
  palettes: Palette[]
  activePaletteName: string
  onSelectPalette: (name: string) => void
  sensitivity: number
  onSensitivityChange: (value: number) => void
  isFrozen: boolean
  onToggleFreeze: () => void
  onExport: () => void
  onOpenAbout: () => void
  videoRecordingSupported: boolean
  isRecording: boolean
  recordingSeconds: number
  onToggleRecording: () => void
}

function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/** Auto-hiding control bar: palette, sensitivity, freeze, export, record, and about. */
export function Hud({
  visible,
  palettes,
  activePaletteName,
  onSelectPalette,
  sensitivity,
  onSensitivityChange,
  isFrozen,
  onToggleFreeze,
  onExport,
  onOpenAbout,
  videoRecordingSupported,
  isRecording,
  recordingSeconds,
  onToggleRecording,
}: HudProps) {
  return (
    <motion.div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center pb-6"
      initial={false}
      animate={{ opacity: visible ? 1 : 0, y: visible ? 0 : 16 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-5 rounded-full border border-white/10 bg-black/40 px-6 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2">
          {palettes.map((palette) => {
            const mid = palette.colors[Math.floor(palette.colors.length / 2)]
            const last = palette.colors[palette.colors.length - 1]
            return (
              <button
                key={palette.name}
                type="button"
                onClick={() => onSelectPalette(palette.name)}
                title={palette.name}
                aria-label={`Palette: ${palette.name}`}
                aria-pressed={palette.name === activePaletteName}
                className={`h-6 w-6 rounded-full border transition ${
                  palette.name === activePaletteName
                    ? 'scale-110 border-white/90'
                    : 'border-white/20 hover:border-white/50'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${palette.colors[0]}, ${mid}, ${last})`,
                }}
              />
            )
          })}
        </div>

        <div className="h-5 w-px bg-white/10" />

        <label className="flex items-center gap-2 text-xs tracking-wide text-white/60">
          <span className="font-sans">Sensitivity</span>
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.05}
            value={sensitivity}
            onChange={(e) => onSensitivityChange(Number(e.target.value))}
            className="h-1 w-24 cursor-pointer accent-white/80"
          />
        </label>

        <div className="h-5 w-px bg-white/10" />

        <button
          type="button"
          onClick={onToggleFreeze}
          disabled={isRecording}
          title={isRecording ? 'Stop recording to freeze' : undefined}
          className="font-sans text-xs tracking-wide text-white/70 transition hover:text-white disabled:opacity-40"
        >
          {isFrozen ? 'Resume' : 'Freeze'}
        </button>

        <button
          type="button"
          onClick={onExport}
          className="font-sans text-xs tracking-wide text-white/70 transition hover:text-white"
        >
          Export PNG
        </button>

        {videoRecordingSupported && (
          <button
            type="button"
            onClick={onToggleRecording}
            disabled={isFrozen}
            title={isFrozen ? 'Unfreeze to record' : undefined}
            className="flex items-center gap-2 font-sans text-xs tracking-wide text-white/70 transition hover:text-white disabled:opacity-40"
          >
            {isRecording && (
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" aria-hidden="true" />
            )}
            {isRecording ? `Stop • ${formatSeconds(recordingSeconds)}` : 'Record'}
          </button>
        )}

        <button
          type="button"
          onClick={onOpenAbout}
          aria-label="About Resonance"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 font-sans text-xs text-white/70 transition hover:border-white/50 hover:text-white"
        >
          ?
        </button>
      </div>
    </motion.div>
  )
}
