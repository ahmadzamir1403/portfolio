// Faithful miniature 2D pixel RPG clearing inspired by Agent Guild (C + Win32/GDI).
const LOGICAL_W = 320
const LOGICAL_H = 200

const HERO_DEFS = [
  { name: 'guild_knight', color: '#8be8cb', hat: '#4ca68a', x: 76, y: 128 },
  { name: 'guild_bard', color: '#b497ff', hat: '#6d56b3', x: 118, y: 116 },
  { name: 'guild_ranger', color: '#f28db2', hat: '#a84d72', x: 96, y: 146 },
]

export function initAgentGuildWidget(container) {
  if (!container) return { setActive() {}, destroy() {} }

  const canvas = container.querySelector('[data-guild-canvas]')
  const hudEl = container.querySelector('[data-guild-hud]')
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return { setActive() {}, destroy() {} }

  canvas.width = LOGICAL_W
  canvas.height = LOGICAL_H
  ctx.imageSmoothingEnabled = false

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  let active = false
  let frame = 0
  let lastTime = 0
  let tickAcc = 0
  let elapsed = 0
  let gold = 4
  let kos = 1

  const heroes = HERO_DEFS.map((def, i) => ({
    ...def,
    homeX: def.x,
    homeY: def.y,
    targetId: null,
    swingTimer: 0,
    bobPhase: i * 2.1,
  }))

  let nextMonsterId = 1
  const monsters = [
    { id: nextMonsterId++, x: 214, y: 74, hp: 3, maxHp: 3, hitFlash: 0, phase: 0 },
    { id: nextMonsterId++, x: 244, y: 132, hp: 3, maxHp: 3, hitFlash: 0, phase: 1.7 },
  ]
  const popups = []

  function spawnMonster(x, y) {
    if (monsters.length >= 6) monsters.shift()
    const clampedX = Math.max(36, Math.min(LOGICAL_W - 36, x))
    const clampedY = Math.max(36, Math.min(LOGICAL_H - 32, y))
    monsters.push({
      id: nextMonsterId++,
      x: clampedX,
      y: clampedY,
      hp: 3,
      maxHp: 3,
      hitFlash: 0.15,
      phase: Math.random() * Math.PI * 2,
    })
  }

  function update(dt) {
    elapsed += dt

    if (monsters.length < 2 && Math.random() < dt * 0.6) {
      spawnMonster(155 + Math.random() * 120, 46 + Math.random() * 108)
    }

    for (const m of monsters) {
      m.hitFlash = Math.max(0, m.hitFlash - dt)
      m.x += Math.sin(elapsed * 1.1 + m.phase) * 5 * dt
      m.y += Math.cos(elapsed * 0.9 + m.phase) * 4 * dt
    }

    for (const h of heroes) {
      h.swingTimer = Math.max(0, h.swingTimer - dt)
      let target = monsters.find(m => m.id === h.targetId)
      if (!target && monsters.length > 0) {
        // Pick nearest monster.
        target = monsters.reduce((best, m) =>
          Math.hypot(m.x - h.x, m.y - h.y) < Math.hypot(best.x - h.x, best.y - h.y) ? m : best,
        )
        h.targetId = target.id
      }

      const destX = target ? target.x - 12 : h.homeX + Math.sin(elapsed * 0.8 + h.bobPhase) * 14
      const destY = target ? target.y : h.homeY + Math.cos(elapsed * 0.7 + h.bobPhase) * 8
      const dx = destX - h.x
      const dy = destY - h.y
      const dist = Math.hypot(dx, dy)

      if (dist > 3) {
        const speed = target ? 38 : 20
        h.x += (dx / dist) * Math.min(dist, speed * dt)
        h.y += (dy / dist) * Math.min(dist, speed * dt)
      } else if (target && h.swingTimer === 0) {
        h.swingTimer = 0.72
        target.hp -= 1
        target.hitFlash = 0.18
        popups.push({ x: target.x, y: target.y - 10, text: '-1', color: '#fff3c4', life: 0.65 })
        if (target.hp <= 0) {
          const idx = monsters.indexOf(target)
          if (idx !== -1) monsters.splice(idx, 1)
          kos += 1
          const drop = Math.random() < 0.7 ? 1 : 2
          gold += drop
          popups.push({ x: target.x, y: target.y - 16, text: `+${drop}g`, color: '#f4c76b', life: 0.9 })
          h.targetId = null
          if (hudEl) hudEl.textContent = `${heroes.length} questing · ${gold} gold · ${kos} KOs`
        }
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].y -= 14 * dt
      popups[i].life -= dt
      if (popups[i].life <= 0) popups.splice(i, 1)
    }
  }

  function drawTree(tx, ty) {
    ctx.fillStyle = '#3a2a1e'
    ctx.fillRect(tx + 4, ty + 11, 4, 5)
    ctx.fillStyle = '#20452e'
    ctx.fillRect(tx + 1, ty + 3, 10, 9)
    ctx.fillStyle = '#2b5d3d'
    ctx.fillRect(tx + 2, ty, 8, 6)
  }

  function draw() {
    // Clearing grass
    ctx.fillStyle = '#18271f'
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H)

    // Dirt trails
    ctx.fillStyle = '#433d2b'
    ctx.fillRect(42, 124, 150, 14)
    ctx.fillRect(102, 66, 124, 12)
    ctx.fillRect(102, 66, 14, 70)
    ctx.fillRect(212, 66, 14, 72)

    // Silverleaf Shore pond
    ctx.fillStyle = '#254a57'
    ctx.fillRect(228, 140, 56, 32)
    ctx.fillStyle = '#326373'
    ctx.fillRect(236, 146, 36, 16)
    ctx.fillStyle = '#4e8ea1'
    ctx.fillRect(244 + Math.round(Math.sin(elapsed * 2) * 2), 152, 12, 2)

    // Perimeter pine trees
    for (let x = 6; x < LOGICAL_W - 14; x += 18) {
      drawTree(x, 6)
    }
    for (let y = 26; y < LOGICAL_H - 22; y += 22) {
      drawTree(6, y)
      drawTree(LOGICAL_W - 20, y)
    }

    // Camp tent & flickering campfire
    ctx.fillStyle = '#6c5a3e'
    ctx.fillRect(36, 104, 24, 16)
    ctx.fillStyle = '#2d251b'
    ctx.fillRect(44, 111, 8, 9)
    const flame = Math.sin(elapsed * 12) > 0 ? 1 : 0
    ctx.fillStyle = '#e06d24'
    ctx.fillRect(66, 138, 6, 5)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(67, 135 - flame, 4, 4)

    // Subtle region labels
    ctx.fillStyle = 'rgba(182, 214, 194, 0.45)'
    ctx.font = '7px monospace'
    ctx.fillText('THE CAMP', 34, 98)
    ctx.fillText('MOSSFALL GROVE', 136, 56)
    ctx.fillText('SILVERLEAF SHORE', 216, 134)

    // Monsters (Moss Munchers)
    for (const m of monsters) {
      const mx = Math.round(m.x)
      const my = Math.round(m.y)
      ctx.fillStyle = m.hitFlash > 0 ? '#ffffff' : '#6cc25b'
      ctx.fillRect(mx - 6, my - 5, 12, 10)
      ctx.fillStyle = m.hitFlash > 0 ? '#ffffff' : '#4a943c'
      ctx.fillRect(mx - 4, my - 8, 8, 3)
      ctx.fillStyle = '#111914'
      ctx.fillRect(mx - 3, my - 2, 2, 2)
      ctx.fillRect(mx + 2, my - 2, 2, 2)
      // Tiny HP bar
      ctx.fillStyle = '#101614'
      ctx.fillRect(mx - 6, my - 12, 12, 2)
      ctx.fillStyle = '#e06d53'
      ctx.fillRect(mx - 6, my - 12, Math.round((m.hp / m.maxHp) * 12), 2)
    }

    // Pixel heroes
    for (const h of heroes) {
      const hx = Math.round(h.x)
      const hy = Math.round(h.y + Math.sin(elapsed * 5 + h.bobPhase) * 1)
      ctx.fillStyle = h.hat
      ctx.fillRect(hx - 4, hy - 8, 8, 3)
      ctx.fillStyle = h.color
      ctx.fillRect(hx - 5, hy - 5, 10, 7)
      ctx.fillStyle = '#12181f'
      ctx.fillRect(hx - 3, hy - 3, 2, 2)
      ctx.fillRect(hx + 1, hy - 3, 2, 2)
      ctx.fillStyle = '#2d3748'
      ctx.fillRect(hx - 4, hy + 2, 3, 4)
      ctx.fillRect(hx + 1, hy + 2, 3, 4)

      if (h.swingTimer > 0.45) {
        ctx.fillStyle = '#fff5cc'
        ctx.fillRect(hx + 6, hy - 5, 6, 2)
        ctx.fillRect(hx + 9, hy - 8, 2, 8)
      }
    }

    // Floating damage / gold popups
    ctx.font = 'bold 8px monospace'
    for (const p of popups) {
      ctx.fillStyle = p.color
      ctx.fillText(p.text, Math.round(p.x - 4), Math.round(p.y))
    }
  }

  function tick(now) {
    if (!active || document.hidden || motionQuery.matches) {
      frame = 0
      return
    }
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0
    lastTime = now
    tickAcc += dt
    if (tickAcc >= 1 / 30) {
      update(tickAcc)
      draw()
      tickAcc = 0
    }
    frame = window.requestAnimationFrame(tick)
  }

  function sync() {
    window.cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
    tickAcc = 0
    draw()
    if (active && !document.hidden && !motionQuery.matches) {
      frame = window.requestAnimationFrame(tick)
    }
  }

  function onCanvasClick(event) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = ((event.clientX - rect.left) / rect.width) * LOGICAL_W
    const y = ((event.clientY - rect.top) / rect.height) * LOGICAL_H
    spawnMonster(x, y)
    draw()
  }

  canvas.addEventListener('click', onCanvasClick)
  document.addEventListener('visibilitychange', sync)
  draw()

  return {
    setActive(nextActive) {
      active = Boolean(nextActive)
      sync()
    },
    destroy() {
      active = false
      window.cancelAnimationFrame(frame)
      canvas.removeEventListener('click', onCanvasClick)
      document.removeEventListener('visibilitychange', sync)
    },
  }
}
