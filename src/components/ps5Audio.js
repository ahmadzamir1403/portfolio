// Continuous, serene, echoey PS5-inspired background music:
// - Zero noise buffers, zero ConvolverNode (mathematically impossible to buzz)
// - 4-tap warm stereo space echo (0.29s L, 0.47s R, 0.71s L, 1.07s R with lowpass damping)
// - Overlapping felt-electric-piano / glass-harp broken chord progression (Cmaj9 -> Am9 -> Fmaj9 -> G6sus4)
const TAB_NOTES = [523.25, 587.33, 659.25, 783.99]
const CHORD_PROGRESSION = [
  [261.63, 392.0, 493.88, 587.33, 659.25], // Cmaj9 (C4 G4 B4 D5 E5)
  [220.0, 329.63, 493.88, 587.33, 659.25], // Am9   (A3 E4 B4 D5 E5)
  [174.61, 329.63, 392.0, 523.25, 659.25], // Fmaj9 (F3 E4 G4 C5 E5)
  [196.0, 293.66, 392.0, 493.88, 587.33],  // G6    (G3 D4 G4 B4 D5)
]
const MOOD_BRIGHTNESS = [1.0, 0.9, 0.96, 1.06, 1.0]
const MASTER_GAIN = 0.28

export function createPs5Audio() {
  let ctx = null
  let masterOut = null
  let spaceBus = null
  let started = false
  let musicTimer = 0
  let chordStep = 0
  let lastTickTime = 0
  let brightness = 1.0

  function ensureContext() {
    if (document.hidden) return null
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null
    try {
      ctx ??= new AudioCtx()
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {})
      }
      return ctx
    } catch {
      return null
    }
  }

  function createPanner(audio, panValue) {
    if (typeof audio.createStereoPanner === 'function') {
      const panner = audio.createStereoPanner()
      panner.pan.setValueAtTime(panValue, audio.currentTime)
      return panner
    }
    return null
  }

  function buildSpaceEcho(audio) {
    if (started || !audio) return
    started = true
    const now = audio.currentTime

    masterOut = audio.createGain()
    masterOut.gain.setValueAtTime(0.0001, now)
    masterOut.gain.linearRampToValueAtTime(MASTER_GAIN, now + 1.2)
    masterOut.connect(audio.destination)

    // Input bus for all echoing background music
    spaceBus = audio.createGain()
    spaceBus.gain.setValueAtTime(1, now)

    // Direct soft dry signal
    const dryGain = audio.createGain()
    dryGain.gain.setValueAtTime(0.55, now)
    spaceBus.connect(dryGain)
    dryGain.connect(masterOut)

    // 4-tap warm stereo space echo with lowpass damping and clean cross-feedback
    const tapSpecs = [
      { time: 0.29, pan: -0.45, cutoff: 1550, wet: 0.42 },
      { time: 0.47, pan: 0.48, cutoff: 1400, wet: 0.38 },
      { time: 0.71, pan: -0.35, cutoff: 1250, wet: 0.32 },
      { time: 1.07, pan: 0.38, cutoff: 1100, wet: 0.26 },
    ]

    const tapNodes = tapSpecs.map(spec => {
      const delay = audio.createDelay(2.0)
      delay.delayTime.setValueAtTime(spec.time, now)

      const damp = audio.createBiquadFilter()
      damp.type = 'lowpass'
      damp.frequency.setValueAtTime(spec.cutoff, now)

      const wet = audio.createGain()
      wet.gain.setValueAtTime(spec.wet, now)

      const panner = createPanner(audio, spec.pan)

      spaceBus.connect(delay)
      delay.connect(damp)
      damp.connect(wet)
      if (panner) {
        wet.connect(panner)
        panner.connect(masterOut)
      } else {
        wet.connect(masterOut)
      }

      return { delay, damp }
    })

    // Gentle clean cross-feedback between tap 0 <-> tap 1 and tap 2 <-> tap 3
    const fb01 = audio.createGain()
    const fb10 = audio.createGain()
    const fb23 = audio.createGain()
    const fb32 = audio.createGain()
    fb01.gain.setValueAtTime(0.42, now)
    fb10.gain.setValueAtTime(0.42, now)
    fb23.gain.setValueAtTime(0.38, now)
    fb32.gain.setValueAtTime(0.38, now)

    tapNodes[0].damp.connect(fb01)
    fb01.connect(tapNodes[1].delay)
    tapNodes[1].damp.connect(fb10)
    fb10.connect(tapNodes[0].delay)

    tapNodes[2].damp.connect(fb23)
    fb23.connect(tapNodes[3].delay)
    tapNodes[3].damp.connect(fb32)
    fb32.connect(tapNodes[2].delay)

    playChordPhrase(audio)
    scheduleMusic()
  }

  function playChordPhrase(audio) {
    if (!audio || !spaceBus || document.hidden || audio.state !== 'running') return
    const now = audio.currentTime
    const chord = CHORD_PROGRESSION[chordStep % CHORD_PROGRESSION.length]
    chordStep += 1

    const pans = [-0.35, 0.28, -0.2, 0.34, 0]

    chord.forEach((freq, idx) => {
      const start = now + idx * 0.38
      const osc1 = audio.createOscillator()
      const osc2 = audio.createOscillator()
      const gain1 = audio.createGain()
      const gain2 = audio.createGain()
      const lp = audio.createBiquadFilter()
      const panner = createPanner(audio, pans[idx % pans.length])

      // Velvety felt electric-piano / glass-harp timbre (pure sine + very soft octave shimmer)
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(freq, start)
      osc2.type = 'sine'
      osc2.frequency.setValueAtTime(freq * 2, start)

      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(1400 * brightness, start)

      const peak = (idx === 0 ? 0.034 : 0.026) * brightness
      gain1.gain.setValueAtTime(0.0001, start)
      gain1.gain.linearRampToValueAtTime(peak, start + 0.42)
      gain1.gain.exponentialRampToValueAtTime(0.0001, start + 5.2)

      gain2.gain.setValueAtTime(0.0001, start)
      gain2.gain.linearRampToValueAtTime(peak * 0.16, start + 0.28)
      gain2.gain.exponentialRampToValueAtTime(0.0001, start + 2.4)

      osc1.connect(gain1)
      osc2.connect(gain2)
      gain1.connect(lp)
      gain2.connect(lp)

      if (panner) {
        lp.connect(panner)
        panner.connect(spaceBus)
      } else {
        lp.connect(spaceBus)
      }

      osc1.onended = () => {
        osc1.disconnect()
        osc2.disconnect()
        gain1.disconnect()
        gain2.disconnect()
        lp.disconnect()
        panner?.disconnect()
      }

      osc1.start(start)
      osc2.start(start)
      osc1.stop(start + 5.3)
      osc2.stop(start + 2.5)
    })
  }

  function scheduleMusic() {
    window.clearTimeout(musicTimer)
    if (document.hidden || !ctx || ctx.state !== 'running') return
    musicTimer = window.setTimeout(() => {
      if (!document.hidden && ctx && ctx.state === 'running') {
        playChordPhrase(ctx)
        scheduleMusic()
      }
    }, 5400)
  }

  function unlockAndStart() {
    const audio = ensureContext()
    if (!audio) return
    if (audio.state === 'running') {
      buildSpaceEcho(audio)
    } else if (audio.state === 'suspended') {
      audio.resume().then(() => buildSpaceEcho(audio)).catch(() => {})
    }
  }

  function scheduleUiTone({ freqStart, freqEnd, duration, gainPeak, delay = 0, pan = 0 }) {
    const audio = ensureContext()
    if (!audio) return
    const fire = () => {
      if (document.hidden || audio.state !== 'running') return
      buildSpaceEcho(audio)
      const now = audio.currentTime + delay
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      const panner = createPanner(audio, pan)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freqStart, now)
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration)
      }
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.012, duration * 0.25))
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      osc.connect(gain)
      if (panner) {
        gain.connect(panner)
        panner.connect(masterOut)
      } else {
        gain.connect(masterOut)
      }
      osc.onended = () => {
        osc.disconnect()
        gain.disconnect()
        panner?.disconnect()
      }
      osc.start(now)
      osc.stop(now + duration + 0.02)
    }
    if (audio.state === 'running') fire()
    else if (audio.state === 'suspended') audio.resume().then(fire).catch(() => {})
  }

  window.addEventListener('pointerdown', unlockAndStart, { passive: true })
  window.addEventListener('keydown', unlockAndStart, { passive: true })

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !masterOut) return
    const now = ctx.currentTime
    masterOut.gain.cancelScheduledValues(now)
    masterOut.gain.setValueAtTime(Math.max(0.0001, masterOut.gain.value), now)
    if (document.hidden) {
      window.clearTimeout(musicTimer)
      masterOut.gain.linearRampToValueAtTime(0.0001, now + 0.35)
    } else {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      masterOut.gain.linearRampToValueAtTime(MASTER_GAIN, now + 0.8)
      playChordPhrase(ctx)
      scheduleMusic()
    }
  })

  return {
    setMood(index = 0) {
      brightness = MOOD_BRIGHTNESS[Math.max(0, Math.min(MOOD_BRIGHTNESS.length - 1, index))] || 1.0
    },
    playEnter() {
      scheduleUiTone({ freqStart: 523.25, freqEnd: 523.25, duration: 0.35, gainPeak: 0.045, delay: 0, pan: -0.2 })
      scheduleUiTone({ freqStart: 659.25, freqEnd: 659.25, duration: 0.35, gainPeak: 0.04, delay: 0.06, pan: 0 })
      scheduleUiTone({ freqStart: 987.77, freqEnd: 987.77, duration: 0.4, gainPeak: 0.032, delay: 0.12, pan: 0.2 })
    },
    playReturn() {
      scheduleUiTone({ freqStart: 783.99, freqEnd: 659.25, duration: 0.16, gainPeak: 0.038, delay: 0, pan: 0.15 })
      scheduleUiTone({ freqStart: 523.25, freqEnd: 523.25, duration: 0.22, gainPeak: 0.034, delay: 0.07, pan: -0.15 })
    },
    playTick(direction = 1) {
      const now = performance.now()
      if (now - lastTickTime < 45) return
      lastTickTime = now
      scheduleUiTone({
        freqStart: direction >= 0 ? 920 : 860,
        freqEnd: direction >= 0 ? 1140 : 740,
        duration: 0.04,
        gainPeak: 0.034,
        pan: direction >= 0 ? 0.18 : -0.18,
      })
    },
    playTab(index = 0) {
      const freq = TAB_NOTES[Math.max(0, Math.min(TAB_NOTES.length - 1, index))]
      scheduleUiTone({
        freqStart: freq,
        freqEnd: freq * 1.04,
        duration: 0.065,
        gainPeak: 0.035,
        pan: (index - 1.5) * 0.14,
      })
    },
    playClick() {
      scheduleUiTone({ freqStart: 680, freqEnd: 880, duration: 0.045, gainPeak: 0.035 })
    },
  }
}
