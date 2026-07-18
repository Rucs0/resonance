const MIME_TYPE_CANDIDATES = [
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
  'video/mp4',
]

const DEFAULT_FPS = 30
const DEFAULT_MAX_DURATION_MS = 90_000

export interface RecordingHandle {
  stop: () => void
}

/** Whether this browser can record canvas + audio at all (mainly false on older Safari). */
export function isVideoRecordingSupported(): boolean {
  return (
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  )
}

function pickSupportedMimeType(): string | null {
  for (const type of MIME_TYPE_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(type)) return type
  }
  return null
}

function extensionFor(mimeType: string): string {
  return mimeType.includes('mp4') ? 'mp4' : 'webm'
}

/**
 * Records the canvas's live output — plus, if provided, an audio stream —
 * as a single video file. Captures the piece actually happening (sound and
 * visuals together evolving over time), not just a final still. Stops
 * automatically after `maxDurationMs` as a safety cap if never stopped
 * manually; `onComplete` fires exactly once, from whichever stop path wins.
 */
export function startCanvasRecording(
  canvas: HTMLCanvasElement,
  audioStream: MediaStream | null,
  onComplete: (blob: Blob, extension: string) => void,
  maxDurationMs: number = DEFAULT_MAX_DURATION_MS,
): RecordingHandle | null {
  const mimeType = pickSupportedMimeType()
  if (!mimeType) return null

  const videoStream = canvas.captureStream(DEFAULT_FPS)
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()]
  if (audioStream) tracks.push(...audioStream.getAudioTracks())

  const recorder = new MediaRecorder(new MediaStream(tracks), { mimeType })
  const chunks: Blob[] = []

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data)
  }
  recorder.onstop = () => {
    window.clearTimeout(timeoutId)
    onComplete(new Blob(chunks, { type: mimeType }), extensionFor(mimeType))
  }

  recorder.start()
  const timeoutId = window.setTimeout(() => {
    if (recorder.state !== 'inactive') recorder.stop()
  }, maxDurationMs)

  return {
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop()
    },
  }
}
