import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { AboutOverlay } from './AboutOverlay'
import { Hud } from './Hud'
import { getMaxDevicePixelRatio, getParticleBudgetScale } from '../engine/deviceTier'
import { downloadBlob } from '../engine/download'
import { exportCanvasPng } from '../engine/exportImage'
import { isVideoRecordingSupported, startCanvasRecording, type RecordingHandle } from '../engine/exportVideo'
import { DEFAULT_PALETTE, PALETTES } from '../engine/palettes'
import { RenderEngine } from '../engine/RenderEngine'
import type { SoundEngine } from '../engine/SoundEngine'
import { applySensitivity } from '../engine/types'

const HUD_HIDE_DELAY_MS = 3000
const videoRecordingSupported = isVideoRecordingSupported()

interface CanvasStageProps {
  soundEngine: SoundEngine
}

/**
 * Full-screen canvas driving the RenderEngine off live SoundEngine data,
 * plus the HUD (palette, sensitivity, freeze, export, record, about) that
 * controls it. By the time this mounts, an audio source is already running
 * — mic permission / upload / demo selection happens upstream in
 * PermissionStep.
 */
export function CanvasStage({ soundEngine }: CanvasStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const renderEngineRef = useRef<RenderEngine | null>(null)
  const recordingHandleRef = useRef<RecordingHandle | null>(null)

  const [activePaletteName, setActivePaletteName] = useState(DEFAULT_PALETTE.name)
  const [sensitivity, setSensitivity] = useState(1)
  const [isFrozen, setIsFrozen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [hudVisible, setHudVisible] = useState(true)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)

  // The render loop reads these via refs so the mount-only RAF effect always
  // sees the latest value without needing to be re-created on every change.
  const sensitivityRef = useRef(sensitivity)
  const frozenRef = useRef(isFrozen)

  if (!renderEngineRef.current) {
    renderEngineRef.current = new RenderEngine(DEFAULT_PALETTE.colors, getParticleBudgetScale())
  }

  useEffect(() => {
    sensitivityRef.current = sensitivity
  }, [sensitivity])

  useEffect(() => {
    frozenRef.current = isFrozen
  }, [isFrozen])

  useEffect(() => {
    const palette = PALETTES.find((p) => p.name === activePaletteName) ?? DEFAULT_PALETTE
    renderEngineRef.current?.setPalette(palette.colors)
  }, [activePaletteName])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const renderEngine = renderEngineRef.current!

    let width = 0
    let height = 0
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, getMaxDevicePixelRatio())
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderEngine.resize(width, height)
    }

    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    let frameId = 0
    let lastTime = performance.now()

    const frame = (now: number) => {
      // Clamp dt so a backgrounded tab doesn't produce a huge catch-up jump.
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (!frozenRef.current) {
        const bands = applySensitivity(soundEngine.getBands(), sensitivityRef.current)
        renderEngine.update(bands, dt)
        renderEngine.draw(ctx, bands)
      }

      frameId = requestAnimationFrame(frame)
    }

    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
    }
  }, [soundEngine])

  useEffect(() => {
    let hideTimeout: number | undefined

    const showHud = () => {
      setHudVisible(true)
      window.clearTimeout(hideTimeout)
      hideTimeout = window.setTimeout(() => setHudVisible(false), HUD_HIDE_DELAY_MS)
    }

    showHud()
    window.addEventListener('mousemove', showHud)
    window.addEventListener('touchstart', showHud)
    window.addEventListener('keydown', showHud)
    window.addEventListener('click', showHud)

    return () => {
      window.clearTimeout(hideTimeout)
      window.removeEventListener('mousemove', showHud)
      window.removeEventListener('touchstart', showHud)
      window.removeEventListener('keydown', showHud)
      window.removeEventListener('click', showHud)
    }
  }, [])

  useEffect(() => {
    if (!isRecording) return
    const interval = window.setInterval(() => setRecordingSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(interval)
  }, [isRecording])

  useEffect(() => {
    return () => {
      recordingHandleRef.current?.stop()
    }
  }, [])

  const handleExport = () => {
    if (canvasRef.current) {
      exportCanvasPng(canvasRef.current, `resonance-${Date.now()}.png`)
    }
  }

  const handleStartRecording = () => {
    if (!canvasRef.current) return
    const handle = startCanvasRecording(canvasRef.current, soundEngine.getAudioStream(), (blob, extension) => {
      downloadBlob(blob, `resonance-${Date.now()}.${extension}`)
      recordingHandleRef.current = null
      setIsRecording(false)
      setRecordingSeconds(0)
    })
    if (handle) {
      recordingHandleRef.current = handle
      setIsRecording(true)
      setRecordingSeconds(0)
    }
  }

  const handleToggleRecording = () => {
    if (isRecording) {
      recordingHandleRef.current?.stop()
    } else {
      handleStartRecording()
    }
  }

  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
    >
      <canvas ref={canvasRef} className="h-full w-full" />

      <Hud
        visible={hudVisible}
        palettes={PALETTES}
        activePaletteName={activePaletteName}
        onSelectPalette={setActivePaletteName}
        sensitivity={sensitivity}
        onSensitivityChange={setSensitivity}
        isFrozen={isFrozen}
        onToggleFreeze={() => setIsFrozen((f) => !f)}
        onExport={handleExport}
        onOpenAbout={() => setAboutOpen(true)}
        videoRecordingSupported={videoRecordingSupported}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        onToggleRecording={handleToggleRecording}
      />

      <AboutOverlay open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </motion.div>
  )
}
