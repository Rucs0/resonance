import { useEffect, useRef, useState } from 'react'
import { RenderEngine } from '../engine/RenderEngine'
import { SoundEngine, type SoundEngineStatus } from '../engine/SoundEngine'

/**
 * Full-screen canvas driving the RenderEngine off live SoundEngine data.
 * The mic-enable button here is a temporary stand-in for the dedicated
 * permission-flow screen landing in a later step.
 */
export function CanvasStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const soundEngineRef = useRef<SoundEngine | null>(null)
  const renderEngineRef = useRef<RenderEngine | null>(null)
  const [micStatus, setMicStatus] = useState<SoundEngineStatus>('idle')

  if (!soundEngineRef.current) soundEngineRef.current = new SoundEngine()
  if (!renderEngineRef.current) renderEngineRef.current = new RenderEngine()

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

      const bands = soundEngine.getBands()
      renderEngine.update(bands, dt)
      renderEngine.draw(ctx, bands)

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

  const enableMic = async () => {
    setMicStatus('starting')
    try {
      await soundEngineRef.current!.startMic()
      setMicStatus('running')
    } catch {
      setMicStatus('error')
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
    </div>
  )
}
