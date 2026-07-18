const EXPORT_MIN_SCALE = 2
const EXPORT_MAX_SCALE = 3
const EXPORT_MAX_LONG_EDGE = 4000

/**
 * Upscales the current canvas raster onto an offscreen canvas and downloads
 * it as a PNG. The art is soft/glow-based rather than sharp-edged, so a
 * smoothed upscale of the already-accumulated trail history reads as a
 * crisp poster still rather than a re-simulated (and very different) frame.
 */
export function exportCanvasPng(canvas: HTMLCanvasElement, filename = 'resonance.png'): void {
  const cssWidth = canvas.clientWidth || canvas.width
  const cssHeight = canvas.clientHeight || canvas.height
  const longEdge = Math.max(cssWidth, cssHeight)
  const scale = Math.min(
    EXPORT_MAX_SCALE,
    Math.max(EXPORT_MIN_SCALE, EXPORT_MAX_LONG_EDGE / longEdge),
  )

  const exportCanvas = document.createElement('canvas')
  exportCanvas.width = Math.round(cssWidth * scale)
  exportCanvas.height = Math.round(cssHeight * scale)

  const ctx = exportCanvas.getContext('2d')
  if (!ctx) return

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    canvas,
    0,
    0,
    canvas.width,
    canvas.height,
    0,
    0,
    exportCanvas.width,
    exportCanvas.height,
  )

  exportCanvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }, 'image/png')
}
