import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  EDGE_MARGIN,
  MAX_SPEED,
  applyClickImpulse,
  beginConsoleEntry,
  beginStreamReturn,
  createParticles,
  resizeParticles,
  stepConsoleAmbient,
  stepConsoleEntry,
  stepParticles,
  stepStreamReturn,
  streamY,
} from '../src/components/particlePhysics.js'

import { computePollingStats } from '../src/components/mousePollingWidget.js'
import { createAccount, DEFAULT_ACCOUNT, getInitials, removeAccount } from '../src/components/accounts.js'

test('createParticles produces deterministic stream-aligned and scattered particles', () => {
  const alignedA = createParticles(40, 1280, 720, { seed: 721, scattered: false })
  const alignedB = createParticles(40, 1280, 720, { seed: 721, scattered: false })
  assert.equal(alignedA.length, 40)
  assert.deepEqual(alignedA, alignedB)

  const scattered = createParticles(40, 1280, 720, { seed: 721, scattered: true })
  assert.ok(scattered.some(p => p.flight > 0 && Math.hypot(p.x - p.homeX, p.y - p.homeY) > 50))
})

test('scattered dust gathers into the sweeping curved stream and flows along it', () => {
  const particles = createParticles(60, 1440, 900, { scattered: true })
  const avgDist = () =>
    particles.reduce((sum, p) => sum + Math.hypot(p.x - p.homeX, p.y - p.homeY), 0) / particles.length

  const initialError = avgDist()
  for (let i = 0; i < 180; i++) {
    stepParticles(particles, 1 / 60, i / 60, 1440, 900)
  }
  const gatheredError = avgDist()
  assert.ok(gatheredError < initialError * 0.25, `expected particles to gather (${initialError} -> ${gatheredError})`)

  const startX = particles[10].x
  for (let i = 0; i < 120; i++) {
    stepParticles(particles, 1 / 60, 3 + i / 60, 1440, 900)
  }
  assert.ok(particles[10].x - startX > 40, 'particles should flow continuously along the curve')
})

test('stepParticles is frame-rate independent and clamps large dt spikes safely', () => {
  const at60 = createParticles(16, 1000, 700, { seed: 99, scattered: false })
  const at30 = createParticles(16, 1000, 700, { seed: 99, scattered: false })

  for (let i = 0; i < 120; i++) {
    stepParticles(at60, 1 / 60, 2 + i / 60, 1000, 700)
  }
  for (let i = 0; i < 60; i++) {
    stepParticles(at30, 1 / 30, 2 + i / 30, 1000, 700)
  }

  for (let i = 0; i < at60.length; i++) {
    const dx = Math.abs(at60[i].x - at30[i].x)
    const dy = Math.abs(at60[i].y - at30[i].y)
    assert.ok(dx < 3, `expected comparable X drift, got diff ${dx}`)
    assert.ok(dy < 3, `expected comparable Y drift, got diff ${dy}`)
  }

  const spiked = createParticles(10, 1000, 700, { seed: 99, scattered: true })
  stepParticles(spiked, 10, 10, 1000, 700, { x: 500, y: 350, vx: 5000, vy: -5000, strength: 1 })
  for (const p of spiked) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y))
    assert.ok(Math.hypot(p.vx, p.vy) <= MAX_SPEED + 0.001)
  }
})

test('visible dust does not recycle when only homeX crosses the edge, and recycles atomically off-screen', () => {
  const [p] = createParticles(1, 1000, 700)
  Object.assign(p, { homeX: 1047, x: 980, y: 350, speed: 60, vx: 60, flight: 0 })
  stepParticles([p], 1 / 30, 4, 1000, 700)
  assert.ok(p.x > 980 && p.x < 990, 'visible particle must not jump')

  p.x = 1000 + EDGE_MARGIN + 1
  p.flight = 0.2
  stepParticles([p], 1 / 30, 4, 1000, 700)
  assert.equal(p.x, -EDGE_MARGIN)
  assert.equal(p.homeX, -EDGE_MARGIN)
  assert.equal(p.flight, 0)
})

test('pointer repulsion and click scatter push dust outward and spring smoothly back', () => {
  const [near, zeroDist] = createParticles(2, 1000, 700)
  Object.assign(near, { homeX: 520, x: 520, y: 350, vx: 0, vy: 0 })
  Object.assign(zeroDist, { homeX: 500, x: 500, y: 350, vx: 0, vy: 0 })

  stepParticles([near, zeroDist], 1 / 60, 1, 1000, 700, { x: 500, y: 350, vx: 0, vy: 0, strength: 1 })
  assert.ok(near.vx > 0, 'particle to the right of pointer should be pushed right')
  assert.ok(Number.isFinite(zeroDist.x) && Number.isFinite(zeroDist.y))

  applyClickImpulse([near], 500, 350)
  assert.ok(near.flight > 0, 'click impulse should briefly release particle into flight')
  assert.ok(Math.hypot(near.vx, near.vy) <= MAX_SPEED)

  for (let i = 0; i < 180; i++) {
    stepParticles([near], 1 / 60, 1 + i / 60, 1000, 700)
  }
  assert.ok(Math.abs(near.x - near.homeX) < 35)
})

test('console entry gathers all particles around portrait target and returns smoothly to stream', () => {
  const particles = createParticles(120, 1440, 900)
  const target = { x: 1320, y: 34, radius: 22 }
  beginConsoleEntry(particles, 1440, 900)

  assert.ok(particles.every(p => p.isRing), 'all particles should enter the profile ring')

  stepConsoleEntry(particles, 1, 2, 1440, 900, target)
  for (const p of particles) {
    const dist = Math.hypot(p.x - target.x, p.y - target.y)
    assert.ok(dist >= target.radius - 2 && dist <= target.radius + 2, `expected ring radius ~22, got ${dist}`)
  }

  // Ambient step keeps all particles locked to updated target after resize.
  const newTarget = { x: 960, y: 34, radius: 22 }
  stepConsoleAmbient(particles, 1 / 60, 2.5, 1024, 768, newTarget)
  for (const p of particles) {
    const dist = Math.hypot(p.x - newTarget.x, p.y - newTarget.y)
    assert.ok(dist >= newTarget.radius - 2 && dist <= newTarget.radius + 2)
  }

  // Return glides every particle back to its curved stream position cleanly.
  beginStreamReturn(particles)
  stepStreamReturn(particles, 1, 3.5, 1024, 768)
  for (const p of particles) {
    assert.equal(p.isRing, false)
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y))
    assert.ok(Math.abs(p.x - p.homeX) < 0.01)
  }
})

test('resizeParticles scales x, y, homeX, and spreadY proportionally without slingshot reset', () => {
  const particles = createParticles(20, 1000, 500)
  particles[0].homeX = 300
  particles[0].x = 250
  particles[0].y = 100
  particles[0].spreadY = 20
  const resized = resizeParticles(particles, 1000, 500, 2000, 1000, 30)
  assert.equal(resized.length, 30)
  assert.equal(resized[0].homeX, 600)
  assert.equal(resized[0].x, 500)
  assert.equal(resized[0].y, 200)
  assert.equal(resized[0].spreadY, 40)
  assert.equal(resized[0].homeY, streamY(600, 2000, 1000, 40))
})

test('renderPage outputs PS5 Welcome screen, Console tabs, Project Tile Rail, all 5 projects, and no n8n', async () => {
  const { renderPage } = await import('../src/renderPage.js')
  const html = renderPage()
  assert.ok(html.includes('id="welcome-screen"'))
  assert.ok(html.includes('id="console-shell"'))
  assert.ok(html.includes('id="project-rail"'))
  assert.ok(html.includes('role="tablist"'))
  assert.ok(html.includes('Ahmad Zamir'))
  assert.ok(html.includes('Internship Logbook'))
  assert.ok(html.includes('gh-board'))
  assert.ok(html.includes('Resume Screener'))
  assert.ok(html.includes('MouseBatteryTaskbar'))
  assert.ok(html.includes('Agent Guild'))
  assert.ok(!html.toLowerCase().includes('n8n'))
  assert.ok(!html.includes('motion-toggle'))
  assert.ok(!html.includes('id="project-gallery"'))
  assert.ok(html.includes('/images/ahmad-zamir.webp'))
  assert.ok(html.includes('/images/moon.webp'))
  assert.ok(html.includes('/projects/logbook-workspace.webp'))
  assert.ok(html.includes('/projects/logbook-home.webp'))
  assert.ok(html.includes('/projects/gh-board-kanban.webp'))
  assert.ok(html.includes('/projects/mouse-battery-flyout.webp'))
  assert.ok(html.includes('/projects/agent-guild-world.webp'))
  assert.ok(html.includes('id="ps5-mood"'))
  assert.ok(html.includes('ps5-keyart-layer'))
  assert.ok(html.includes('id="polling-meter"'))
  assert.ok(html.includes('data-guild-widget'))
  assert.ok(html.includes('id="account-row"'))
  assert.ok(html.includes('id="add-account-btn"'))
  assert.ok(html.includes('id="add-account-dialog"'))
  assert.ok(html.includes('data-account-id="ahmad"'))
  assert.ok(html.includes('id="ps5-clock"'))
  assert.ok(html.includes('id="rail-active-title"'))
  assert.ok(html.includes('preview-card'))
  assert.ok(!html.includes('id="rail-prev"'))
  assert.ok(!html.toLowerCase().includes('press anywhere to enter'))
  assert.ok(!html.includes('sound-toggle'))
})

test('accounts helper validates names, builds initials, and protects built-in account', () => {
  assert.equal(getInitials('Alex Tan'), 'AT')
  assert.equal(getInitials('Saki'), 'SA')
  assert.equal(createAccount('   '), null)

  const acc = createAccount('  Recruiter Guest  ', '#7dc7a4')
  assert.equal(acc.name, 'Recruiter Guest')
  assert.equal(acc.initials, 'RG')
  assert.equal(acc.color, '#7dc7a4')
  assert.equal(acc.builtIn, false)

  const list = [acc]
  assert.equal(removeAccount(list, DEFAULT_ACCOUNT.id).length, 1)
  assert.equal(removeAccount(list, acc.id).length, 0)
})

test('computePollingStats accurately measures 1000Hz and 125Hz polling and ignores stale samples', () => {
  assert.deepEqual(computePollingStats([], 1000), { hz: 0, intervalMs: 0 })
  assert.deepEqual(computePollingStats([999], 1000), { hz: 0, intervalMs: 0 })

  // Steady 1000 Hz (1 ms intervals)
  const samples1k = Array.from({ length: 101 }, (_, i) => 1000 + i)
  assert.deepEqual(computePollingStats(samples1k, 1100, 500), { hz: 1000, intervalMs: 1 })

  // Steady 125 Hz (8 ms intervals) with stale early sample ignored
  const samples125 = [100, 1000, 1008, 1016, 1024, 1032]
  assert.deepEqual(computePollingStats(samples125, 1032, 500), { hz: 125, intervalMs: 8 })
})
