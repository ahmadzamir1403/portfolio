// Unified PS5 particle physics:
// - Welcome screen: scattered entry -> sweeping S-curved dust stream -> continuous flow
// - Console entry: brief outward burst -> ALL particles curl smoothly into a luminous ring
//   orbiting the top-right header profile picture
// - Return: smooth glide back into the sweeping curved stream with zero slingshot or blackout.
export const EDGE_MARGIN = 48
export const MAX_DT = 0.05
export const INTERACTION_RADIUS = 165
export const MAX_SPEED = 420
export const ENTRY_DURATION = 1.05

function createRng(seed = 721) {
  let state = seed % 2147483647
  if (state <= 0) state += 2147483646
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

export function streamY(x, width, height, spread) {
  const portrait = Math.max(0, Math.min(1, (height / Math.max(1, width) - 1) / 0.6))
  const along = x / Math.max(1, width)
  const desktop = 0.82 - along * 0.38 - Math.sin(along * Math.PI * 2) * 0.1
  const skyWidth = Math.max(width, height * 1.1)
  const offset = (x - width / 2) / Math.max(1, skyWidth)
  const mobile = 0.68 - offset * 0.42 - Math.sin(offset * Math.PI) * 0.1
  return height * (desktop + (mobile - desktop) * portrait) + spread
}

function makeStreamParticle(random, index, count, width, height) {
  const depth = random()
  const along = (index + random()) / Math.max(1, count)
  const homeX = along * width
  const portrait = Math.max(0, Math.min(1, (height / Math.max(1, width) - 1) / 0.6))
  const spreadY = (random() + random() + random() - 1.5) * height * (0.14 + portrait * 0.09)
  const homeY = streamY(homeX, width, height, spreadY)
  const scale = Math.max(0.85, Math.min(1, width / 738))
  return {
    homeX,
    homeY,
    x: homeX,
    y: homeY,
    vx: 0,
    vy: 0,
    lineWidth: width,
    lineHeight: height,
    spreadY,
    speed: 24 + depth * 36,
    radius: (0.65 + depth ** 2 * 1.45) * scale,
    depth,
    phase: random() * Math.PI * 2,
    flight: 0,
    isRing: false,
    ringAngle: 0,
    entryX: homeX,
    entryY: homeY,
    scatterX: homeX,
    scatterY: homeY,
    returnX: homeX,
    returnY: homeY,
  }
}

export function createParticles(count, width, height, { seed = 721, scattered = false } = {}) {
  const random = createRng(seed)
  const safeWidth = Math.max(1, width)
  const safeHeight = Math.max(1, height)
  const total = Math.max(0, count)

  const particles = Array.from({ length: total }, (_, index) =>
    makeStreamParticle(random, index, total, safeWidth, safeHeight),
  )

  if (scattered) {
    for (const particle of particles) {
      particle.x = random() * safeWidth
      particle.y = random() * safeHeight
      particle.vx = (random() - 0.5) * 80
      particle.vy = (random() - 0.5) * 50
      particle.flight = 0.08 + random() * 0.16
    }
  }

  return particles
}

export function resizeParticles(particles, oldWidth, oldHeight, newWidth, newHeight, targetCount = particles.length) {
  const safeNewW = Math.max(1, newWidth)
  const safeNewH = Math.max(1, newHeight)
  const scaleX = oldWidth > 0 ? safeNewW / oldWidth : 1
  const scaleY = oldHeight > 0 ? safeNewH / oldHeight : 1
  const scale = Math.max(0.85, Math.min(1, safeNewW / 738))

  const next = particles.slice(0, Math.max(0, targetCount))
  for (const particle of next) {
    particle.x *= scaleX
    particle.y *= scaleY
    particle.homeX *= scaleX
    particle.spreadY *= scaleY
    particle.vx *= scaleX
    particle.vy *= scaleY
    particle.entryX *= scaleX
    particle.entryY *= scaleY
    particle.scatterX *= scaleX
    particle.scatterY *= scaleY
    particle.returnX *= scaleX
    particle.returnY *= scaleY
    particle.lineWidth = safeNewW
    particle.lineHeight = safeNewH
    particle.radius = (0.65 + particle.depth ** 2 * 1.45) * scale
    particle.homeY = streamY(particle.homeX, safeNewW, safeNewH, particle.spreadY)
  }

  if (next.length < targetCount) {
    const random = createRng(721 + next.length * 97 + Math.round(safeNewW))
    while (next.length < targetCount) {
      next.push(makeStreamParticle(random, next.length, targetCount, safeNewW, safeNewH))
    }
  }

  return next
}

export function applyClickImpulse(particles, clickX, clickY, radius = 210, strength = 190) {
  if (radius <= 0 || strength <= 0) return
  for (const particle of particles) {
    if (particle.isRing) continue
    const dx = particle.x - clickX
    const dy = particle.y - clickY
    const distance = Math.hypot(dx, dy)
    if (distance >= radius) continue
    const u = 1 - distance / radius
    const falloff = u * u * (3 - 2 * u)
    const dirX = distance > 0.5 ? dx / distance : Math.cos(particle.phase)
    const dirY = distance > 0.5 ? dy / distance : Math.sin(particle.phase)
    const impulse = falloff * strength * (0.6 + particle.depth * 0.5)
    particle.vx += dirX * impulse
    particle.vy += dirY * impulse
    particle.flight = Math.max(particle.flight, 0.18 + falloff * 0.22)
    const speed = Math.hypot(particle.vx, particle.vy)
    if (speed > MAX_SPEED) {
      const ratio = MAX_SPEED / speed
      particle.vx *= ratio
      particle.vy *= ratio
    }
  }
}

export function beginConsoleEntry(particles, width, height) {
  const safeW = Math.max(1, width)
  const safeH = Math.max(1, height)
  const total = Math.max(1, particles.length)

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]
    p.isRing = true
    p.entryX = p.x
    p.entryY = p.y
    p.vx = 0
    p.vy = 0
    p.flight = 0
    const distance = Math.min(safeW * 0.28, safeH * 0.22, 60 + p.depth * 140)
    p.scatterX = Math.max(4, Math.min(safeW - 4, p.x + Math.cos(p.phase) * distance))
    p.scatterY = Math.max(4, Math.min(safeH - 4, p.y + Math.sin(p.phase) * distance))
    p.ringAngle = (i / total) * Math.PI * 2
  }
}

export function stepConsoleEntry(particles, progress, time, width, height, target) {
  const clamped = Math.max(0, Math.min(1, progress))
  const burstEnd = 0.18

  for (const p of particles) {
    if (clamped < burstEnd) {
      const t = clamped / burstEnd
      const eased = 1 - (1 - t) ** 3
      p.x = p.entryX + (p.scatterX - p.entryX) * eased
      p.y = p.entryY + (p.scatterY - p.entryY) * eased
      continue
    }

    const delay = p.depth * 0.08
    const t = Math.max(0, Math.min(1, (clamped - burstEnd - delay) / Math.max(0.01, 1 - burstEnd - delay)))
    const eased = t * t * (3 - 2 * t)
    const u = 1 - eased

    if (target) {
      const angle = p.ringAngle + time * 0.28 + u * Math.PI * 0.75
      const ringRadius = target.radius + Math.sin(time * 1.6 + p.phase) * 1.5
      const endX = target.x + Math.cos(angle) * ringRadius
      const endY = target.y + Math.sin(angle) * ringRadius
      const curve = Math.min(1, Math.hypot(endX - p.scatterX, endY - p.scatterY) / 170)
      const ctrlX = p.scatterX + (endX - p.scatterX) * 0.28 + Math.sin(p.phase) * 58 * curve
      const ctrlY = p.scatterY + (endY - p.scatterY) * 0.72 + Math.cos(p.phase) * 44 * curve
      p.x = u * u * p.scatterX + 2 * u * eased * ctrlX + eased * eased * endX
      p.y = u * u * p.scatterY + 2 * u * eased * ctrlY + eased * eased * endY
    }
  }
}

export function stepConsoleAmbient(particles, dt, time, width, height, target) {
  if (!target) return
  for (const p of particles) {
    const angle = p.ringAngle + time * 0.28
    const ringRadius = target.radius + Math.sin(time * 1.6 + p.phase) * 1.5
    p.x = target.x + Math.cos(angle) * ringRadius
    p.y = target.y + Math.sin(angle) * ringRadius
    p.vx = 0
    p.vy = 0
  }
}

export function beginStreamReturn(particles) {
  for (const p of particles) {
    p.returnX = p.x
    p.returnY = p.y
    p.vx = 0
    p.vy = 0
    p.flight = 0
    p.isRing = false
  }
}

export function stepStreamReturn(particles, progress, time, width, height) {
  const clamped = Math.max(0, Math.min(1, progress))
  for (const p of particles) {
    const delay = p.depth * 0.06
    const t = Math.max(0, Math.min(1, (clamped - delay) / Math.max(0.01, 1 - delay)))
    const eased = t * t * (3 - 2 * t)
    p.homeY = streamY(p.homeX, width, height, p.spreadY)
    const endX = p.homeX
    const endY = p.homeY + Math.sin(time * 0.9 + p.phase) * (10 + p.depth * 10)
    p.x = p.returnX + (endX - p.returnX) * eased
    p.y = p.returnY + (endY - p.returnY) * eased
  }
}

export function stepParticles(particles, dt, time, width, height, pointer = null) {
  const safeDt = Math.max(0, Math.min(dt, MAX_DT))
  if (safeDt === 0 || width <= 0 || height <= 0) return

  const flow = Math.max(0, Math.min(1, time - 1.6))
  const hasPointer = Boolean(pointer && pointer.strength > 0.001)
  const pointerVx = hasPointer ? Math.max(-420, Math.min(420, pointer.vx || 0)) : 0
  const pointerVy = hasPointer ? Math.max(-420, Math.min(420, pointer.vy || 0)) : 0

  for (const particle of particles) {
    particle.flight = Math.max(0, particle.flight - safeDt)
    const returning = particle.flight === 0

    particle.homeX += particle.speed * flow * safeDt

    if (particle.x > width + EDGE_MARGIN) {
      particle.homeX = -EDGE_MARGIN
      particle.homeY = streamY(particle.homeX, width, height, particle.spreadY)
      const resetY = particle.homeY + Math.sin(time * 0.9 + particle.phase) * (10 + particle.depth * 10)
      particle.x = -EDGE_MARGIN
      particle.y = resetY
      particle.vx = particle.speed * flow
      particle.vy = 0
      particle.flight = 0
      continue
    }

    if (particle.x < -EDGE_MARGIN * 1.5) {
      particle.homeX = width + EDGE_MARGIN
      particle.homeY = streamY(particle.homeX, width, height, particle.spreadY)
      const resetY = particle.homeY + Math.sin(time * 0.9 + particle.phase) * (10 + particle.depth * 10)
      particle.x = width + EDGE_MARGIN
      particle.y = resetY
      particle.vx = 0
      particle.vy = 0
      particle.flight = 0
      continue
    }

    particle.homeY = streamY(particle.homeX, width, height, particle.spreadY)
    const targetY = particle.homeY + Math.sin(time * 0.9 + particle.phase) * (10 + particle.depth * 10)

    if (returning) {
      particle.vx += (particle.homeX - particle.x) * 9 * safeDt
      particle.vy += (targetY - particle.y) * 9 * safeDt
    }

    if (hasPointer) {
      const dx = particle.x - pointer.x
      const dy = particle.y - pointer.y
      const distance = Math.hypot(dx, dy)
      if (distance < INTERACTION_RADIUS) {
        const u = 1 - distance / INTERACTION_RADIUS
        const falloff = u * u * (3 - 2 * u)
        const dirX = distance > 0.5 ? dx / distance : Math.cos(particle.phase)
        const dirY = distance > 0.5 ? dy / distance : Math.sin(particle.phase)
        const repulsion = falloff * pointer.strength * (260 + particle.depth * 180) * safeDt
        particle.vx += dirX * repulsion + pointerVx * falloff * pointer.strength * 0.32 * safeDt
        particle.vy += dirY * repulsion + pointerVy * falloff * pointer.strength * 0.32 * safeDt
      }
    }

    const drag = Math.exp(-(returning ? 5 : 1.2) * safeDt)
    particle.vx *= drag
    particle.vy *= drag

    const speed = Math.hypot(particle.vx, particle.vy)
    if (speed > MAX_SPEED) {
      const ratio = MAX_SPEED / speed
      particle.vx *= ratio
      particle.vy *= ratio
    }

    particle.x += particle.vx * safeDt
    particle.y += particle.vy * safeDt
  }
}
