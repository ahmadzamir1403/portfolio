export function computeWorkScrollState({ scrollTop = 0, maxScroll = 0, revealOffset = 0 } = {}) {
  if (!Number.isFinite(maxScroll) || maxScroll <= 0) {
    return { progress: 0, heroOpacity: 1, showcaseReveal: 0, isRevealed: false }
  }
  const safeScrollTop = Math.max(0, Number.isFinite(scrollTop) ? scrollTop : 0)
  const denom =
    Number.isFinite(revealOffset) && revealOffset > 0 ? Math.min(revealOffset, maxScroll) : maxScroll
  const progress = Math.max(0, Math.min(1, safeScrollTop / denom))
  const heroOpacity = Math.max(0, Math.min(1, 1 - progress * 1.65))
  const rawReveal = Math.max(0, Math.min(1, (progress - 0.08) / 0.92))
  const showcaseReveal = rawReveal === 0 ? 0 : 1 - (1 - rawReveal) ** 2.2
  return {
    progress,
    heroOpacity,
    showcaseReveal,
    isRevealed: progress >= 0.45,
  }
}

export function computePreviewRevealTop({ currentScrollTop = 0, panelTop = 0, stripTop = 0, topOffset = 10 } = {}) {
  const safeScrollTop = Number.isFinite(currentScrollTop) ? currentScrollTop : 0
  const safePanelTop = Number.isFinite(panelTop) ? panelTop : 0
  const safeStripTop = Number.isFinite(stripTop) ? stripTop : 0
  const safeOffset = Number.isFinite(topOffset) ? topOffset : 10
  return Math.max(0, Math.round(safeScrollTop + (safeStripTop - safePanelTop) - safeOffset))
}
