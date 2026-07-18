import { useEffect, useRef, useState } from 'react'
import { AboutOverlay } from './AboutOverlay'
import { Hud } from './Hud'
import { exportCanvasPng } from '../engine/exportImage'
import { DEFAULT_PALETTE, PALETTES } from '../engine/palettes'
import { RenderEngine } from '../engine/RenderEngine'
import { SoundEngine, type SoundEngineStatus } from '../engine/SoundEngine'
import { applySensitivity } from '../engine/types'

const HUD_HIDE_DELAY_MS = 3000

/**
 * Full-screen canvas driving the RenderEngine off live SoundEngine data,
 * plus the HUD (palette, sensitivity, freeze, export, about) that controls
 * it. The mic-enable button here is a temporary stand-in for the dedicated
 * permission-flow screen landing in a later step.
 */
export function CanvasStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const soundEngineRef = useRef<SoundEngine | null>(null)
  const renderEngineRef = useRef<RenderEngine | null>(null)
  const [micStatus, setMicStatus] = useState<SoundEngineStatus>('idle')

  const [activePaletteName, setActivePaletteName] = useState(DEFAULT_PALETTE.name)
  const [sensitivity, setSensitivity] = useState(1)
  const [isFrozen, setIsFrozen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [hudVisible, setHudVisible] = useState(true)

  // The render loop reads these via refs so the mount-only RAF effect always
  // sees the latest value without needing to be re-created on every change.
  const sensitivityRef = useRef(sensitivity)
  const frozenRef = useRef(isFrozen)

  if (!soundEngineRef.current) soundEngineRef.current = new SoundEngine()
  if (!renderEngineRef.current) renderEngineRef.current = new RenderEngine(DEFAULT_PALETTE.colors)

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

    const soundEngine = soundEngineRef.current!
    const renderEngine = renderEngineRef.current!

    let width = 0
    let height = 0
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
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
  }, [])

  useEffect(() => {
    const soundEngine = soundEngineRef.current
    return () => {
      soundEngine?.stop()
    }
  }, [])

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

  const enableMic = async () => {
    setMicStatus('starting')
    try {
      await soundEngineRef.current!.startMic()
      setMicStatus('running')
    } catch {
      setMicStatus('error')
    }
  }

  const handleExport = () => {
    if (canvasRef.current) {
      exportCanvasPng(canvasRef.current, `resonance-${Date.now()}.png`)
    }
  }

  return (
    <div className="fixed inset-0">
      <canvas ref={canvasRef} className="h-full w-full" />
      {micStatus !== 'running' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <div className="flex flex-col items-center gap-4 text-center">
            {micStatus === 'error' ? (
              <p className="max-w-xs font-sans text-sm text-white/70">
                Microphone access was denied. File upload fallback is coming soon.
              </p>
            ) : (
              <button
                type="button"
                onClick={enableMic}
                disabled={micStatus === 'starting'}
                className="rounded-full border border-white/30 px-6 py-3 font-sans text-sm tracking-wide text-white/90 transition hover:border-white/60 hover:bg-white/10 disabled:opacity-50"
              >
                {micStatus === 'starting' ? 'Requesting…' : 'Enable Microphone'}
              </button>
            )}
          </div>
        </div>
      )}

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
      />

      <AboutOverlay open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  )
}
