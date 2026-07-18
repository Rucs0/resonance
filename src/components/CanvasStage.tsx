import { useEffect, useRef } from 'react'

/**
 * Full-screen canvas with a resize-aware requestAnimationFrame loop.
 * This is the scaffold the RenderEngine will later draw into — for now
 * it just proves the render loop and DPR-aware sizing are correct.
 */
export function CanvasStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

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
    }

    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)

    let frameId = 0
    let start = performance.now()

    const frame = (now: number) => {
      const t = (now - start) / 1000

      ctx.fillStyle = '#05050a'
      ctx.fillRect(0, 0, width, height)

      // Placeholder breathing glow to visually confirm the loop is alive.
      const radius = Math.min(width, height) * (0.12 + 0.02 * Math.sin(t * 1.5))
      const gradient = ctx.createRadialGradient(
        width / 2,
        height / 2,
        0,
        width / 2,
        height / 2,
        radius,
      )
      gradient.addColorStop(0, 'rgba(180, 160, 255, 0.35)')
      gradient.addColorStop(1, 'rgba(180, 160, 255, 0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2)
      ctx.fill()

      frameId = requestAnimationFrame(frame)
    }

    frameId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="fixed inset-0 h-full w-full" />
}
