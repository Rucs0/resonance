# Resonance

**This artwork is generated in real time from live audio signal processing driving a generative particle system — it could not exist without technology.**

Resonance is a browser-based generative art instrument. It listens to your voice, music, or the ambience of a room and turns the live frequency content into an evolving abstract composition. You don't draw here — you paint with sound, and the canvas accumulates a visual memory of that sound, so the finished piece is a one-of-a-kind portrait of a specific span of time.

Built for Hack the Arts 2026, under the theme *"create art that wouldn't exist without technology."*

![Demo GIF placeholder — replace with an actual capture of Resonance in action](docs/demo.gif)

**Live demo:** [resonance.vercel.app](https://resonance.vercel.app) *(replace with your deployed URL)*

## How it works

1. **Listening.** The Web Audio API (`AudioContext` + `AnalyserNode`) reads live frequency and time-domain data, either from your microphone, an uploaded audio file, or a small procedurally generated demo track — no bundled audio asset required.
2. **Analysis.** Each frame, the raw FFT bins are collapsed into three normalized band energies — bass, mid, treble — plus overall RMS amplitude.
3. **Generation.** Those bands drive a noise-based flow field (3D simplex noise, sampled as x, y, time) that steers a pool of up to ~1,900 particles:
   - **Bass** reshapes the field itself — louder low end tightens its spatial scale and multiplies turbulence, producing tighter, more chaotic swirls.
   - **Amplitude** scales overall particle speed and how many "flow" particles are alive.
   - **Mid** shifts particle hue in a gentle "breathing" range.
   - **Treble** spawns a second tier of short-lived, brighter "spark" particles for fine detail.
4. **Memory.** Instead of clearing the canvas each frame, a translucent fill is drawn over it and particles render with additive (`lighter`) blending. Trails accumulate rather than reset, so the piece is literally shaped by everything that's been heard so far — freeze it at any point and export a high-resolution still.
5. **Rhythm.** A spectral-flux onset detector (the bin-to-bin rise in the magnitude spectrum, checked against an adaptive threshold from recent history) picks out actual beats and hits — claps, kicks, a sung syllable starting — rather than just reacting to raw loudness. Each detected beat fires a synchronized expanding pulse ring, a burst of extra spark particles, and a brief glow boost across the whole piece.

## Features

- Live microphone input, audio file upload, or a one-click procedurally synthesized demo track (no mic required)
- Five curated color palettes (Aurora, Ember, Tide, Nocturne, Bloom) — particles sample from the active palette, not the full rainbow
- **Beat/onset detection** — true spectral-flux rhythm detection (not just amplitude) triggers a synced visual pulse on every detected beat
- Sensitivity slider, freeze toggle, and 2–3x high-resolution PNG export
- **Time-lapse video export with audio** — records the canvas and the live audio together (via `MediaRecorder` + `captureStream`) into a downloadable clip, so you can capture the piece actually happening, not just a final frame
- Auto-hiding HUD so the art stays the focus
- Graceful fallbacks: denied mic, silent room, resized/rotated viewport, unsupported browsers (video export hides itself if `MediaRecorder`/`captureStream` aren't available)
- Device-aware performance scaling so it stays close to 60fps on phones, not just desktop

## Tech stack

- [Vite](https://vite.dev/) + [React 19](https://react.dev/) + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/) for styling
- [Framer Motion](https://motion.dev/) for UI transitions (landing, permission flow, HUD, overlays — never the art itself)
- HTML Canvas 2D for rendering, driven by a `requestAnimationFrame` loop
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) for microphone/file input and FFT analysis
- [`simplex-noise`](https://github.com/jwagner/simplex-noise.js) for the flow field
- No backend — everything runs client-side

## Architecture

```
src/
  engine/
    SoundEngine.ts     Web Audio wrapper: mic / file / demo sources -> AudioBands
    RenderEngine.ts     Flow-field particle system, driven by AudioBands
    demoSynth.ts        Procedurally generated ambient demo track
    noise.ts            3D simplex noise wrapper for the flow field
    palettes.ts         Curated color palettes
    color.ts            hex -> HSL conversion
    exportImage.ts       High-resolution PNG export
    exportVideo.ts       Time-lapse video export (canvas + audio) via MediaRecorder
    download.ts          Shared blob-download helper
    deviceTier.ts       Particle-budget / DPR scaling for weaker devices
    types.ts            Shared AudioBands type + sensitivity scaling
  components/
    Landing.tsx          Title screen
    PermissionStep.tsx   Mic request + upload/demo fallback
    CanvasStage.tsx      Canvas + render loop + HUD wiring
    Hud.tsx               Palette, sensitivity, freeze, export, record, about
    AboutOverlay.tsx      Concept + theme-fit statement
```

`SoundEngine` and `RenderEngine` are independent, fully typed modules with no framework dependency — React only orchestrates them.

## Getting started

```bash
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`). A microphone works best over `https://` or `localhost`.

```bash
npm run build     # type-checks and builds to dist/
npm run lint       # oxlint
npm run preview    # serve the production build locally
```

## Deploying to Vercel

This is a static Vite app — Vercel auto-detects the framework with zero config.

```bash
npm install -g vercel   # if you don't have it
vercel
```

Or connect the repo in the [Vercel dashboard](https://vercel.com/new) with:

- **Build command:** `npm run build`
- **Output directory:** `dist`

## Credits

- Flow-field noise: [`simplex-noise`](https://github.com/jwagner/simplex-noise.js) by Jonas Wagner
- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts
