import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computePreviewRevealTop, computeWorkScrollState } from '../src/components/previewScroll.js'
import { renderPage } from '../src/renderPage.js'

test('computeWorkScrollState returns zero progress when panel is not scrollable', () => {
  assert.deepEqual(computeWorkScrollState({ scrollTop: 120, maxScroll: 0, revealOffset: 400 }), {
    progress: 0,
    heroOpacity: 1,
    showcaseReveal: 0,
    isRevealed: false,
  })
  assert.deepEqual(computeWorkScrollState({ scrollTop: 50, maxScroll: -10 }), {
    progress: 0,
    heroOpacity: 1,
    showcaseReveal: 0,
    isRevealed: false,
  })
})

test('computeWorkScrollState clamps progress, fade curves, and isRevealed at 0.45 threshold', () => {
  const below = computeWorkScrollState({ scrollTop: 200, maxScroll: 600, revealOffset: 500 })
  assert.equal(below.progress, 0.4)
  assert.ok(Math.abs(below.heroOpacity - 0.34) < 0.001)
  assert.ok(below.showcaseReveal > 0.6 && below.showcaseReveal < 0.65)
  assert.equal(below.isRevealed, false)

  const atThreshold = computeWorkScrollState({ scrollTop: 225, maxScroll: 600, revealOffset: 500 })
  assert.equal(atThreshold.progress, 0.45)
  assert.ok(atThreshold.heroOpacity > 0.25 && atThreshold.heroOpacity < 0.27)
  assert.ok(atThreshold.showcaseReveal > 0.67 && atThreshold.showcaseReveal < 0.72)
  assert.equal(atThreshold.isRevealed, true)

  const clampedHigh = computeWorkScrollState({ scrollTop: 900, maxScroll: 600, revealOffset: 500 })
  assert.equal(clampedHigh.progress, 1)
  assert.equal(clampedHigh.heroOpacity, 0)
  assert.equal(clampedHigh.showcaseReveal, 1)
  assert.equal(clampedHigh.isRevealed, true)

  const clampedLow = computeWorkScrollState({ scrollTop: -40, maxScroll: 600, revealOffset: 500 })
  assert.equal(clampedLow.progress, 0)
  assert.equal(clampedLow.heroOpacity, 1)
  assert.equal(clampedLow.showcaseReveal, 0)
  assert.equal(clampedLow.isRevealed, false)
})

test('computePreviewRevealTop aligns bottom strip cleanly and never returns negative values', () => {
  assert.equal(
    computePreviewRevealTop({ currentScrollTop: 0, panelTop: 68, stripTop: 640, topOffset: 10 }),
    562,
  )
  assert.equal(
    computePreviewRevealTop({ currentScrollTop: 120, panelTop: 68, stripTop: 520, topOffset: 10 }),
    562,
  )
  assert.equal(
    computePreviewRevealTop({ currentScrollTop: 0, panelTop: 68, stripTop: 70, topOffset: 10 }),
    0,
  )
})

test('renderPage emits preview showcase and scroll cue only for projects with screenshots', () => {
  const html = renderPage()

  for (const id of ['logbook', 'gh-board', 'mouse-battery-taskbar', 'agent-guild']) {
    const start = html.indexOf(`id="project-stage-${id}"`)
    assert.ok(start !== -1, `expected stage for ${id}`)
    const end = html.indexOf('</article>', start)
    const section = html.slice(start, end)
    assert.ok(section.includes('data-preview-showcase'), `${id} should render full preview showcase`)
    assert.ok(section.includes('data-preview-scroll-cue'), `${id} should render scroll cue`)
    assert.ok(section.includes('data-showcase-img'), `${id} should render showcase image`)
    assert.ok(section.includes('data-showcase-counter'), `${id} should render showcase counter`)
    assert.ok(
      section.indexOf('preview-showcase-media') < section.indexOf('preview-showcase-bar'),
      `${id} should render full image directly under previews before the caption bar`,
    )
  }

  const resumeStart = html.indexOf('id="project-stage-resume-screener"')
  assert.ok(resumeStart !== -1, 'expected stage for resume-screener')
  const resumeEnd = html.indexOf('</article>', resumeStart)
  const resumeSection = html.slice(resumeStart, resumeEnd)
  assert.ok(!resumeSection.includes('data-preview-showcase'), 'resume-screener should omit preview showcase')
  assert.ok(!resumeSection.includes('data-preview-scroll-cue'), 'resume-screener should omit scroll cue')
})
