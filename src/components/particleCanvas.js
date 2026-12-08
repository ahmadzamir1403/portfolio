import {
  applyClickImpulse,
  beginConsoleEntry,
  beginStreamReturn,
  createParticles,
  ENTRY_DURATION,
  MAX_DT,
  resizeParticles,
  stepConsoleAmbient,
  stepConsoleEntry,
  stepParticles,
  stepStreamReturn,
  streamY,
} from './particlePhysics.js'

const COLORS = {
  ivoryCore: '255, 249, 236',
  ivoryHalo: '226, 186, 126',
  champagneCore: '255, 240, 212',
  champagneHalo: '212, 169, 106',
  celestialCore: '240, 247, 255',
  celestialHalo: '148, 184, 224',
  bokehWarm: '244, 225, 188',
  bokehCool: '166, 196, 232',
  mistWarm: '214, 172, 110',
  mistCool: '112, 150, 202',
}

function createCoreSprite(coreRgb, haloRgb) {
  const size = 96
  const half = size / 2
  const sprite = document.createElement('canvas')
  sprite.width = size
  sprite.height = size
  const ctx = sprite.getContext('2d')

  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, `rgba(${coreRgb}, 1)`)
  gradient.addColorStop(0.11, `rgba(${coreRgb}, 0.96)`)
  gradient.addColorStop(0.24, `rgba(${haloRgb}, 0.62)`)
  gradient.addColorStop(0.46, `rgba(${haloRgb}, 0.18)`)
  gradient.addColorStop(0.74, `rgba(${haloRgb}, 0.04)`)
  gradient.addColorStop(1, `rgba(${haloRgb}, 0)`)

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return sprite
}

function createSparkleSprite(coreRgb, haloRgb) {
  const size = 128
  const half = size / 2
  const sprite = document.createElement('canvas')
  sprite.width = size
  sprite.height = size
  const ctx = sprite.getContext('2d')

  const halo = ctx.createRadialGradient(half, half, 0, half, half, half * 0.78)
  halo.addColorStop(0, `rgba(${coreRgb}, 1)`)
  halo.addColorStop(0.12, `rgba(${coreRgb}, 0.88)`)
  halo.addColorStop(0.28, `rgba(${haloRgb}, 0.45)`)
  halo.addColorStop(0.58, `rgba(${haloRgb}, 0.1)`)
  halo.addColorStop(1, `rgba(${haloRgb}, 0)`)
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, size, size)

  // Fine 4-point optical diffraction spikes
  const drawSpike = (length, thickness) => {
    const hGrad = ctx.createLinearGradient(half - length, half, half + length, half)
    hGrad.addColorStop(0, `rgba(${haloRgb}, 0)`)
    hGrad.addColorStop(0.35, `rgba(${haloRgb}, 0.35)`)
    hGrad.addColorStop(0.5, `rgba(${coreRgb}, 0.95)`)
    hGrad.addColorStop(0.65, `rgba(${haloRgb}, 0.35)`)
    hGrad.addColorStop(1, `rgba(${haloRgb}, 0)`)
    ctx.fillStyle = hGrad
    ctx.fillRect(half - length, half - thickness / 2, length * 2, thickness)

    const vGrad = ctx.createLinearGradient(half, half - length, half, half + length)
    vGrad.addColorStop(0, `rgba(${haloRgb}, 0)`)
    vGrad.addColorStop(0.35, `rgba(${haloRgb}, 0.35)`)
    vGrad.addColorStop(0.5, `rgba(${coreRgb}, 0.95)`)
    vGrad.addColorStop(0.65, `rgba(${haloRgb}, 0.35)`)
    vGrad.addColorStop(1, `rgba(${haloRgb}, 0)`)
    ctx.fillStyle = vGrad
    ctx.fillRect(half - thickness / 2, half - length, thickness, length * 2)
  }

  drawSpike(half * 0.94, 1.8)
  drawSpike(half * 0.56, 3.2)
  return sprite
}

function createBokehSprite(rgb) {
  const size = 128
  const half = size / 2
  const sprite = document.createElement('canvas')
  sprite.width = size
  sprite.height = size
  const ctx = sprite.getContext('2d')

  // Authentic camera-lens optical bokeh disc with soft caustic rim
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, `rgba(${rgb}, 0.14)`)
  gradient.addColorStop(0.54, `rgba(${rgb}, 0.18)`)
  gradient.addColorStop(0.74, `rgba(${rgb}, 0.3)`)
  gradient.addColorStop(0.84, `rgba(${rgb}, 0.2)`)
  gradient.addColorStop(0.93, `rgba(${rgb}, 0.05)`)
  gradient.addColorStop(1, `rgba(${rgb}, 0)`)

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return sprite
}

function createMistSprite(rgb) {
  const size = 128
  const half = size / 2
  const sprite = document.createElement('canvas')
  sprite.width = size
  sprite.height = size
  const ctx = sprite.getContext('2d')

  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, `rgba(${rgb}, 0.16)`)
  gradient.addColorStop(0.45, `rgba(${rgb}, 0.06)`)
  gradient.addColorStop(1, `rgba(${rgb}, 0)`)

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return sprite
}

export function initParticleField(
  canvas,
  { initialPaused = false, initialEntered = false, targetEl = null, getTarget = null } = {},
) {
  const context = canvas?.getContext('2d', { alpha: true })
  if (!canvas || !context) {
    return { setPaused() {}, enterConsole() {}, returnToWelcome() {}, destroy() {} }
  }

  const ivoryGoldSprite = createCoreSprite(COLORS.ivoryCore, COLORS.ivoryHalo)
  const champagneSprite = createCoreSprite(COLORS.champagneCore, COLORS.champagneHalo)
  const celestialSprite = createCoreSprite(COLORS.celestialCore, COLORS.celestialHalo)
  const goldSparkleSprite = createSparkleSprite(COLORS.ivoryCore, COLORS.champagneHalo)
  const coolSparkleSprite = createSparkleSprite(COLORS.celestialCore, COLORS.celestialHalo)
  const warmBokehSprite = createBokehSprite(COLORS.bokehWarm)
  const coolBokehSprite = createBokehSprite(COLORS.bokehCool)
  const warmMistSprite = createMistSprite(COLORS.mistWarm)
  const coolMistSprite = createMistSprite(COLORS.mistCool)

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const compactQuery = window.matchMedia('(max-width: 768px), (pointer: coarse)')

  let paused = initialPaused
  let mode = initialEntered ? 'console' : 'stream'
  let transitionStart = 0
  let transitionProgress = initialEntered ? 1 : 0
  let width = 0
  let height = 0
  let particles = []
  let frame = 0
  let previousTime = 0
  let elapsed = 1.6
  let introProgress = initialEntered || initialPaused || motionQuery.matches ? 1 : 0
  let interactionEnergy = 0
  let target = null
  let lastTargetCheck = 0
  let alive = true

  let meteor = null
  let nextMeteorAt = 6.1

  const pointer = {
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    strength: 0,
    active: false,
    touchId: null,
  }

  const canAnimate = () => !paused && !motionQuery.matches && !document.hidden
  const targetCount = () => (compactQuery.matches ? 190 : 540)

  function measureTarget() {
    if (typeof getTarget === 'function') {
      const measured = getTarget()
      if (measured && measured.radius > 0) {
        target = measured
        return target
      }
    }
    target = { x: Math.max(40, width - 56), y: 34, radius: 22 }
    return target
  }

  function spawnMeteor() {
    if (!width || !height) return
    const startX = width * (0.08 + Math.random() * 0.44)
    const startY = height * (0.07 + Math.random() * 0.24)
    const angle = 0.28 + Math.random() * 0.22
    const speed = Math.min(width, 1440) * (0.44 + Math.random() * 0.16)
    meteor = {
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      duration: 0.72 + Math.random() * 0.28,
      warm: Math.random() < 0.4,
    }
  }

  function drawStreamMist(streamAlpha) {
    if (streamAlpha <= 0.01) return
    const nodes = compactQuery.matches ? 5 : 8
    const baseRadius = Math.max(140, Math.min(280, width * 0.19))
    for (let i = 0; i < nodes; i++) {
      const u = (i + 0.35) / nodes
      const x = u * width + Math.sin(elapsed * 0.22 + i * 1.4) * 26
      const y = streamY(x, width, height, Math.sin(i * 2.1) * height * 0.04)
      const radius = baseRadius * (0.82 + (i % 3) * 0.16)
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 0.45 + i * 1.9)
      context.globalAlpha = streamAlpha * 0.24 * pulse
      const sprite = i % 3 === 1 ? coolMistSprite : warmMistSprite
      context.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2)
    }
  }

  function drawMeteor(streamAlpha) {
    if (!meteor || streamAlpha <= 0.02) return
    const t = meteor.age / meteor.duration
    if (t >= 1) return
    const fade = Math.sin(t * Math.PI) * streamAlpha
    const tailScale = 0.16 + 0.1 * (1 - t)
    const tailX = meteor.x - meteor.vx * tailScale
    const tailY = meteor.y - meteor.vy * tailScale
    const rgb = meteor.warm ? COLORS.champagneHalo : COLORS.celestialCore

    const grad = context.createLinearGradient(meteor.x, meteor.y, tailX, tailY)
    grad.addColorStop(0, `rgba(255, 252, 244, ${(0.92 * fade).toFixed(3)})`)
    grad.addColorStop(0.32, `rgba(${rgb}, ${(0.45 * fade).toFixed(3)})`)
    grad.addColorStop(1, `rgba(${rgb}, 0)`)

    context.save()
    context.globalCompositeOperation = 'lighter'
    context.globalAlpha = 1
    context.strokeStyle = grad
    context.lineWidth = 1.6
    context.lineCap = 'round'
    context.beginPath()
    context.moveTo(meteor.x, meteor.y)
    context.lineTo(tailX, tailY)
    context.stroke()

    const headSize = 14
    context.globalAlpha = 0.85 * fade
    context.drawImage(
      meteor.warm ? goldSparkleSprite : coolSparkleSprite,
      meteor.x - headSize,
      meteor.y - headSize,
      headSize * 2,
      headSize * 2,
    )
    context.restore()
  }

  function draw() {
    if (!width || !height) return
    context.clearRect(0, 0, width, height)

    const inRing = mode === 'console'
    const introAlpha = introProgress >= 1 ? 1 : 1 - (1 - introProgress) ** 3
    const streamAlpha =
      (mode === 'stream'
        ? 1
        : mode === 'console'
          ? 0
          : mode === 'entering'
            ? Math.max(0, 1 - transitionProgress * 1.4)
            : Math.max(0, Math.min(1, transitionProgress))) * introAlpha

    drawStreamMist(streamAlpha)

    context.globalCompositeOperation = 'lighter'

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      const twinkle = 0.66 + 0.34 * Math.sin(elapsed * (1.25 + p.depth * 2.35) + p.phase * 3.1)

      if (inRing) {
        context.globalAlpha = (0.24 + p.depth * 0.48) * twinkle
        const half = p.radius * 2.4
        const sprite = p.depth > 0.72 ? ivoryGoldSprite : p.depth > 0.42 ? champagneSprite : celestialSprite
        context.drawImage(sprite, p.x - half, p.y - half, half * 2, half * 2)
        continue
      }

      if (mode === 'stream' && interactionEnergy > 0.04) {
        const speed = Math.hypot(p.vx, p.vy)
        if (speed > 85) {
          const streak = Math.min(26, (speed - 85) * 0.085)
          const inv = 1 / speed
          const tx = p.x - p.vx * inv * streak
          const ty = p.y - p.vy * inv * streak
          context.globalAlpha = Math.min(0.45, ((speed - 85) / 260) * 0.42) * twinkle * interactionEnergy * introAlpha
          context.strokeStyle = p.depth > 0.52 ? `rgb(${COLORS.ivoryHalo})` : `rgb(${COLORS.celestialHalo})`
          context.lineWidth = Math.max(0.8, p.radius * 0.75)
          context.lineCap = 'round'
          context.beginPath()
          context.moveTo(p.x, p.y)
          context.lineTo(tx, ty)
          context.stroke()
        }
      }

      if (p.depth > 0.945) {
        context.globalAlpha = (0.28 + p.depth * 0.34) * (0.78 + 0.22 * twinkle) * introAlpha
        const half = p.radius * 7.2
        const sprite = i % 3 === 0 ? coolBokehSprite : warmBokehSprite
        context.drawImage(sprite, p.x - half, p.y - half, half * 2, half * 2)
      } else if (p.depth > 0.84) {
        context.globalAlpha = (0.42 + p.depth * 0.48) * twinkle * introAlpha
        const half = p.radius * 5.8
        const sprite = i % 4 === 0 ? coolSparkleSprite : goldSparkleSprite
        context.drawImage(sprite, p.x - half, p.y - half, half * 2, half * 2)
      } else if (p.depth > 0.52) {
        context.globalAlpha = (0.28 + p.depth * 0.5) * twinkle * introAlpha
        const half = p.radius * 3.4
        const sprite = i % 3 === 0 ? ivoryGoldSprite : champagneSprite
        context.drawImage(sprite, p.x - half, p.y - half, half * 2, half * 2)
      } else {
        context.globalAlpha = (0.2 + p.depth * 0.44) * twinkle * introAlpha
        const half = p.radius * 2.6
        const sprite = i % 5 === 0 ? champagneSprite : celestialSprite
        context.drawImage(sprite, p.x - half, p.y - half, half * 2, half * 2)
      }
    }

    drawMeteor(streamAlpha)

    context.globalCompositeOperation = 'source-over'
    context.globalAlpha = 1
  }

  function resize() {
    if (!alive) return
    const oldWidth = width
    const oldHeight = height
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return

    const dpr = Math.min(window.devicePixelRatio || 1, compactQuery.matches ? 1.5 : 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    context.setTransform(dpr, 0, 0, dpr, 0, 0)

    measureTarget()

    if (particles.length === 0) {
      particles = createParticles(targetCount(), width, height, {
        scattered: false,
      })
      if (mode === 'console') {
        beginConsoleEntry(particles, width, height)
        stepConsoleEntry(particles, 1, elapsed, width, height, target)
      }
    } else {
      particles = resizeParticles(particles, oldWidth, oldHeight, width, height, targetCount())
      if (mode === 'console') {
        stepConsoleAmbient(particles, 0.001, elapsed, width, height, target)
      }
    }

    draw()
  }

  function updatePointer(dt) {
    const smooth = 1 - Math.exp(-14 * dt)
    const fade = 1 - Math.exp(-(pointer.active ? 10 : 5) * dt)
    const prevX = pointer.x
    const prevY = pointer.y

    pointer.x += (pointer.targetX - pointer.x) * smooth
    pointer.y += (pointer.targetY - pointer.y) * smooth
    pointer.strength += ((pointer.active ? 1 : 0) - pointer.strength) * fade

    if (dt > 0.0001) {
      const rawVx = (pointer.x - prevX) / dt
      const rawVy = (pointer.y - prevY) / dt
      const velSmooth = 1 - Math.exp(-10 * dt)
      pointer.vx += (rawVx - pointer.vx) * velSmooth
      pointer.vy += (rawVy - pointer.vy) * velSmooth
    }

    if (!pointer.active && pointer.strength < 0.002) {
      pointer.strength = 0
      pointer.vx = 0
      pointer.vy = 0
    }

    interactionEnergy = Math.max(interactionEnergy * Math.exp(-2.8 * dt), pointer.strength)
    if (interactionEnergy < 0.005) interactionEnergy = 0
  }

  function updateMeteor(dt) {
    if (mode !== 'stream') {
      meteor = null
      return
    }
    if (meteor) {
      meteor.age += dt
      meteor.x += meteor.vx * dt
      meteor.y += meteor.vy * dt
      if (meteor.age >= meteor.duration) {
        meteor = null
        nextMeteorAt = elapsed + 6.5 + Math.random() * 5
      }
    } else if (elapsed >= nextMeteorAt) {
      spawnMeteor()
    }
  }

  function tick(now) {
    if (!canAnimate()) {
      frame = 0
      return
    }
    const dt = previousTime ? Math.min((now - previousTime) / 1000, MAX_DT) : 0
    previousTime = now

    if (dt > 0) {
      elapsed += dt
      if (introProgress < 1) {
        introProgress = Math.min(1, introProgress + dt / 0.85)
      }
      updatePointer(dt)
      updateMeteor(dt)

      if (mode === 'entering') {
        measureTarget()
        transitionProgress = Math.min(1, (now - transitionStart) / (ENTRY_DURATION * 1000))
        stepConsoleEntry(particles, transitionProgress, elapsed, width, height, target)
        if (transitionProgress >= 1) mode = 'console'
      } else if (mode === 'returning') {
        transitionProgress = Math.min(1, (now - transitionStart) / (ENTRY_DURATION * 1000))
        stepStreamReturn(particles, transitionProgress, elapsed, width, height)
        if (transitionProgress >= 1) mode = 'stream'
      } else if (mode === 'console') {
        if (now - lastTargetCheck > 250) {
          lastTargetCheck = now
          measureTarget()
        }
        stepConsoleAmbient(particles, dt, elapsed, width, height, target)
      } else {
        stepParticles(particles, dt, elapsed, width, height, pointer)
      }
    }

    draw()
    frame = window.requestAnimationFrame(tick)
  }

  function sync() {
    window.cancelAnimationFrame(frame)
    frame = 0
    previousTime = 0
    if (!canAnimate()) {
      pointer.active = false
      pointer.touchId = null
      pointer.strength = 0
      pointer.vx = 0
      pointer.vy = 0
      interactionEnergy = 0
      introProgress = 1
      meteor = null
      if (!document.hidden && width && height) draw()
      return
    }
    frame = window.requestAnimationFrame(tick)
  }

  function enterConsole() {
    measureTarget()
    beginConsoleEntry(particles, width, height)
    if (motionQuery.matches || paused) {
      mode = 'console'
      transitionProgress = 1
      stepConsoleEntry(particles, 1, elapsed, width, height, target)
      draw()
      return
    }
    mode = 'entering'
    transitionProgress = 0
    transitionStart = performance.now()
    sync()
  }

  function returnToWelcome() {
    beginStreamReturn(particles)
    if (motionQuery.matches || paused) {
      mode = 'stream'
      transitionProgress = 1
      stepStreamReturn(particles, 1, elapsed, width, height)
      draw()
      return
    }
    mode = 'returning'
    transitionProgress = 0
    transitionStart = performance.now()
    sync()
  }

  function onPointerMove(event) {
    if (!canAnimate() || mode !== 'stream') return
    if (event.pointerType === 'touch') {
      if (pointer.touchId !== event.pointerId) return
    } else if (event.isPrimary === false) {
      return
    }

    const x = event.clientX
    const y = event.clientY
    if (x < 0 || x > width || y < 0 || y > height) {
      pointer.active = false
      return
    }
    if (!pointer.active) {
      pointer.x = x
      pointer.y = y
      pointer.vx = 0
      pointer.vy = 0
    }
    pointer.targetX = x
    pointer.targetY = y
    pointer.active = true
  }

  function onPointerDown(event) {
    if (!canAnimate() || mode !== 'stream' || event.isPrimary === false) return
    const x = event.clientX
    const y = event.clientY
    if (event.pointerType === 'touch') {
      pointer.touchId = event.pointerId
      pointer.x = x
      pointer.y = y
      pointer.targetX = x
      pointer.targetY = y
      pointer.vx = 0
      pointer.vy = 0
      pointer.active = true
    }
    const interactive =
      event.target instanceof Element
      && event.target.closest('a, button, input, textarea, select, [role="button"], [role="tab"]')
    if (!interactive) {
      interactionEnergy = 1
      applyClickImpulse(particles, x, y)
    }
  }

  function onPointerUp(event) {
    if (event.pointerType === 'touch' && pointer.touchId === event.pointerId) {
      pointer.touchId = null
      pointer.active = false
    }
  }

  function onPointerOut(event) {
    if (!event.relatedTarget) {
      pointer.active = false
      pointer.touchId = null
    }
  }

  function onBlur() {
    pointer.active = false
    pointer.touchId = null
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  if (targetEl) {
    observer.observe(targetEl)
    const headerRight = targetEl.closest('.header-right')
    if (headerRight) observer.observe(headerRight)
    const header = targetEl.closest('.console-header')
    if (header) observer.observe(header)
  }

  resize()
  sync()
  document.fonts?.ready.then(() => {
    if (alive) resize()
  })

  document.addEventListener('visibilitychange', sync)
  motionQuery.addEventListener('change', sync)
  compactQuery.addEventListener('change', resize)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('pointerup', onPointerUp, { passive: true })
  window.addEventListener('pointercancel', onBlur)
  window.addEventListener('pointerout', onPointerOut)
  window.addEventListener('blur', onBlur)

  return {
    setPaused(nextPaused) {
      paused = Boolean(nextPaused)
      sync()
    },
    enterConsole,
    returnToWelcome,
    destroy() {
      alive = false
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      motionQuery.removeEventListener('change', sync)
      compactQuery.removeEventListener('change', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onBlur)
      window.removeEventListener('pointerout', onPointerOut)
      window.removeEventListener('blur', onBlur)
    },
  }
}
