import { AnimatePresence } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { CanvasStage } from './components/CanvasStage'
import { Landing } from './components/Landing'
import { PermissionStep } from './components/PermissionStep'
import { SoundEngine } from './engine/SoundEngine'

type Stage = 'landing' | 'permission' | 'canvas'

function App() {
  const [stage, setStage] = useState<Stage>('landing')
  const soundEngineRef = useRef<SoundEngine | null>(null)
  if (!soundEngineRef.current) soundEngineRef.current = new SoundEngine()

  useEffect(() => {
    const soundEngine = soundEngineRef.current
    return () => {
      soundEngine?.stop()
    }
  }, [])

  return (
    <main className="relative h-dvh w-dvw overflow-hidden bg-[#05050a]">
      <AnimatePresence mode="wait">
        {stage === 'landing' && <Landing key="landing" onBegin={() => setStage('permission')} />}
        {stage === 'permission' && (
          <PermissionStep
            key="permission"
            soundEngine={soundEngineRef.current}
            onReady={() => setStage('canvas')}
          />
        )}
        {stage === 'canvas' && <CanvasStage key="canvas" soundEngine={soundEngineRef.current} />}
      </AnimatePresence>
    </main>
  )
}

export default App
