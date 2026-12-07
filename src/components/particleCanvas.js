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
} from './particlePhysics.js'

const COLORS = {
  bokeh: '244, 225, 188',
  gold: '214, 180, 128',
  cool: '169, 191, 216',
}

function createDustSprite(rgb, isBokeh) {
  const size = isBokeh ? 64 : 32
  const half = size / 2
  const sprite = document.createElement('canvas')
  sprite.width = size
  sprite.height = size
  const ctx = sprite.getContext('2d')

  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  if (isBokeh) {
    gradient.addColorStop(0, `rgba(${rgb}, 0.42)`)
    gradient.addColorStop(0.42, `rgba(${rgb}, 0.12)`)
    gradient.addColorStop(1, `rgba(${rgb}, 0)`)
  } else {
    gradient.addColorStop(0, `rgba(${rgb}, 1)`)
    gradient.addColorStop(0.24, `rgba(${rgb}, 0.92)`)
    gradient.addColorStop(0.36, `rgba(${rgb}, 0.36)`)
    gradient.addColorStop(0.62, `rgba(${rgb}, 0.1)`)
    gradient.addColorStop(1, `rgba(${rgb}, 0)`)
  }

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

  const coolSprite = createDustSprite(COLORS.cool, false)
  const goldSprite = createDustSprite(COLORS.gold, false)
  const bokehSprite = createDustSprite(COLORS.bokeh, true)

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const compactQuery = window.matchMedia('(max-width: 768px), (pointer: coarse)')

  let paused = initialPaused
  let mode = initialEntered ? 'console' : 'stream'
  let transitionStart = 0
  let width = 0
  let height = 0
  let particles = []
  let frame = 0
  let previousTime = 0
  let elapsed = 0
  let target = null
  let lastTargetCheck = 0
  let alive = true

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
  const targetCount = () => (compactQuery.matches ? 140 : 360)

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

  function draw() {
    if (!width || !height) return
    context.clearRect(0, 0, width, height)

    const inRing = mode === 'console'

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      if (inRing) {
        context.globalAlpha = 0.22 + p.depth * 0.42
        const half = p.radius * 2.1
        const sprite = p.depth > 0.55 ? goldSprite : coolSprite
        context.drawImage(sprite, p.x - half, p.y - half, half * 2, half * 2)
      } else {
        context.globalAlpha = 0.22 + p.depth * 0.48
        if (p.depth > 0.96) {
          const half = p.radius * 7.5
          context.drawImage(bokehSprite, p.x - half, p.y - half, half * 2, half * 2)
        } else {
          const half = p.radius * 3.6
          const sprite = p.depth > 0.65 ? goldSprite : coolSprite
          context.drawImage(sprite, p.x - half, p.y - half, half * 2, half * 2)
        }
      }
    }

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
        scattered: mode === 'stream' && !paused && !motionQuery.matches,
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
      updatePointer(dt)

      if (mode === 'entering') {
        measureTarget()
        const progress = Math.min(1, (now - transitionStart) / (ENTRY_DURATION * 1000))
        stepConsoleEntry(particles, progress, elapsed, width, height, target)
        if (progress >= 1) mode = 'console'
      } else if (mode === 'returning') {
        const progress = Math.min(1, (now - transitionStart) / (ENTRY_DURATION * 1000))
        stepStreamReturn(particles, progress, elapsed, width, height)
        if (progress >= 1) mode = 'stream'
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
      stepConsoleEntry(particles, 1, elapsed, width, height, target)
      draw()
      return
    }
    mode = 'entering'
    transitionStart = performance.now()
    sync()
  }

  function returnToWelcome() {
    beginStreamReturn(particles)
    if (motionQuery.matches || paused) {
      mode = 'stream'
      stepStreamReturn(particles, 1, elapsed, width, height)
      draw()
      return
    }
    mode = 'returning'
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
