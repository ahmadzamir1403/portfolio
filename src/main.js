import './index.css'
import './App.css'
import './components/ParticleField.css'
import './components/MoonBattle.css'
import './components/MoonEasterEgg.css'
import { initParticleField } from './components/particleCanvas.js'
import { createPs5Audio } from './components/ps5Audio.js'
import { initMousePollingWidget } from './components/mousePollingWidget.js'
import { initAgentGuildWidget } from './components/agentGuildWidget.js'
import {
  createAccount,
  DEFAULT_ACCOUNT,
  loadCustomAccounts,
  removeAccount,
  saveCustomAccounts,
} from './components/accounts.js'
import { computePreviewRevealTop, computeWorkScrollState } from './components/previewScroll.js'

const SECTION_HASHES = ['work', 'about', 'skills', 'contact']
const SECTION_LABELS = ['Work', 'About', 'Stack', 'Contact']

function hashToPanel(hash) {
  const clean = hash.replace(/^#/, '').toLowerCase()
  if (clean === 'projects' || clean === 'work') return 0
  return SECTION_HASHES.indexOf(clean)
}

function setupClock() {
  const clockEl = document.getElementById('ps5-clock')
  if (!clockEl) return
  function tickClock() {
    clockEl.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  }
  tickClock()
  window.setInterval(tickClock, 15000)
}

function createBackdropController() {
  const moodEl = document.getElementById('ps5-mood')
  const keyartRoot = document.getElementById('ps5-keyart')
  const slots = Array.from(document.querySelectorAll('[data-keyart-slot]'))
  let activeSlot = 0
  let currentKey = ''

  return {
    update({ src, fit = 'cover', moodPrimary, moodSecondary, visible }) {
      if (moodEl) {
        moodEl.style.setProperty('--mood-primary', moodPrimary || '212, 169, 106')
        moodEl.style.setProperty('--mood-secondary', moodSecondary || '82, 118, 168')
        moodEl.classList.toggle('is-active', visible)
      }
      if (!keyartRoot || slots.length < 2) return
      const nextUrl = visible ? src || '' : ''
      keyartRoot.classList.toggle('is-visible', Boolean(nextUrl))
      if (!nextUrl) return
      const key = `${nextUrl}|${fit}`
      if (key === currentKey) return
      currentKey = key
      const nextSlot = activeSlot === 0 ? 1 : 0
      slots[nextSlot].style.backgroundImage = `url("${nextUrl}")`
      slots[nextSlot].classList.toggle('is-contain', fit === 'contain')
      slots[nextSlot].classList.add('is-active')
      slots[activeSlot].classList.remove('is-active')
      activeSlot = nextSlot
    },
  }
}

function setupGuildWidget(audio) {
  const toggleBtn = document.querySelector('[data-guild-toggle]')
  const widgetRoot = document.querySelector('[data-guild-widget]')
  if (!toggleBtn || !widgetRoot) return { syncVisibility() {} }

  const controller = initAgentGuildWidget(widgetRoot)
  let liveSelected = false
  let hostVisible = false

  function sync() {
    widgetRoot.hidden = !liveSelected
    toggleBtn.setAttribute('aria-pressed', liveSelected ? 'true' : 'false')
    toggleBtn.classList.toggle('is-active', liveSelected)
    toggleBtn.textContent = liveSelected ? 'Hide live world' : 'Live world'
    controller.setActive(liveSelected && hostVisible)
  }

  toggleBtn.addEventListener('click', () => {
    liveSelected = !liveSelected
    audio.playClick()
    sync()
  })

  sync()

  return {
    syncVisibility(isVisible) {
      hostVisible = Boolean(isVisible)
      controller.setActive(liveSelected && hostVisible)
    },
  }
}

function setupConsole() {
  setupClock()
  const audio = createPs5Audio()
  const backdrop = createBackdropController()
  const guild = setupGuildWidget(audio)
  initMousePollingWidget(document.getElementById('polling-meter'))

  const root = document.documentElement
  const welcomeScreen = document.getElementById('welcome-screen')
  const accountRow = document.getElementById('account-row')
  const addAccountBtn = document.getElementById('add-account-btn')
  const ahmadCard = document.getElementById('account-ahmad')
  const activeMetaEl = document.getElementById('welcome-active-meta')
  const addDialog = document.getElementById('add-account-dialog')
  const addForm = document.getElementById('add-account-form')
  const newNameInput = document.getElementById('new-account-name')
  const cancelAddBtn = document.getElementById('cancel-add-account')
  const welcomeReturn = document.getElementById('welcome-return')
  const consoleShell = document.getElementById('console-shell')
  const consoleMain = document.getElementById('console-main')
  const panelTrack = document.getElementById('panel-track')
  const panelPrev = document.getElementById('panel-prev')
  const panelNext = document.getElementById('panel-next')
  const panelStatus = document.getElementById('panel-status')
  const headerProfile = document.getElementById('header-profile')
  const headerPortrait = document.getElementById('header-portrait')
  const headerPortraitImg = document.getElementById('header-portrait-img')
  const headerPortraitInitials = document.getElementById('header-portrait-initials')
  const headerProfileText = document.getElementById('header-profile-text')
  const railTitleEl = document.getElementById('rail-active-title')
  const workPanel = document.getElementById('work')
  const railWrap = document.querySelector('.ps5-rail-wrap')
  const keyartRoot = document.getElementById('ps5-keyart')
  const moonBattle = document.getElementById('moon-battle')
  const canvas = document.getElementById('particle-canvas')
  const tabButtons = Array.from(document.querySelectorAll('.console-tab'))
  const dotButtons = Array.from(document.querySelectorAll('.section-dot'))
  const tiles = Array.from(document.querySelectorAll('.project-tile'))
  const stages = Array.from(document.querySelectorAll('.stage-panel'))
  const projectStatusEl = document.getElementById('project-status')

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const initialHashPanel = hashToPanel(window.location.hash)
  let entered = root.dataset.entered === 'true' || initialHashPanel !== -1
  let currentPanel = initialHashPanel !== -1 ? initialHashPanel : 0
  let selectedProject = 0
  let particles = null
  let isPreviewRevealed = false
  let scrollRaf = 0

  function syncWorkMetrics() {
    if (!workPanel) return
    if (railWrap) {
      const railHeight = railWrap.offsetHeight + 36
      if (railHeight > 0) {
        workPanel.style.setProperty('--work-rail-h', `${Math.ceil(railHeight)}px`)
      }
    }
    const activeStrip = stages[selectedProject]?.querySelector('.ps5-bottom-strip')
    if (activeStrip && activeStrip.offsetHeight > 0) {
      workPanel.style.setProperty('--work-strip-h', `${Math.ceil(activeStrip.offsetHeight)}px`)
    }
  }

  function syncWorkScroll() {
    if (!workPanel) return
    const activeStage = stages[selectedProject]
    const activeShowcase = activeStage?.querySelector('[data-preview-showcase]')
    const activeStrip = activeStage?.querySelector('.ps5-bottom-strip')
    const activeCue = activeStage?.querySelector('[data-preview-scroll-cue]')
    const activeCueText = activeCue?.querySelector('[data-scroll-cue-text]')

    if (!entered || currentPanel !== 0 || !activeShowcase) {
      isPreviewRevealed = false
      workPanel.classList.remove('is-preview-scrolled')
      keyartRoot?.style.setProperty('--work-scroll', '0')
      workPanel.style.setProperty('--work-scroll', '0')
      workPanel.style.setProperty('--hero-fade', '1')
      workPanel.style.setProperty('--showcase-reveal', '0')
      if (activeCue) activeCue.setAttribute('aria-label', 'Scroll to full preview')
      if (activeCueText) activeCueText.textContent = 'Scroll for full preview'
      return
    }

    const maxScroll = Math.max(0, workPanel.scrollHeight - workPanel.clientHeight)
    const revealOffset = activeStrip
      ? computePreviewRevealTop({
          currentScrollTop: workPanel.scrollTop,
          panelTop: workPanel.getBoundingClientRect().top,
          stripTop: activeStrip.getBoundingClientRect().top,
          topOffset: 10,
        })
      : maxScroll

    const { progress, heroOpacity, showcaseReveal, isRevealed } = computeWorkScrollState({
      scrollTop: workPanel.scrollTop,
      maxScroll,
      revealOffset,
    })

    isPreviewRevealed = isRevealed
    workPanel.classList.toggle('is-preview-scrolled', isRevealed)
    keyartRoot?.style.setProperty('--work-scroll', progress.toFixed(3))
    workPanel.style.setProperty('--work-scroll', progress.toFixed(3))
    workPanel.style.setProperty('--hero-fade', heroOpacity.toFixed(3))
    workPanel.style.setProperty('--showcase-reveal', showcaseReveal.toFixed(3))
    if (activeCue) {
      activeCue.setAttribute('aria-label', isRevealed ? 'Back to overview' : 'Scroll to full preview')
    }
    if (activeCueText) {
      activeCueText.textContent = isRevealed ? 'Back to overview' : 'Scroll for full preview'
    }
  }

  // Track active preview card per stage so switching projects remembers chosen screenshot.
  function getActiveHeroForStage(stageIndex) {
    const tile = tiles[stageIndex]
    const stage = stages[stageIndex]
    const activePreview = stage?.querySelector('.preview-card.is-active')
    return {
      src: activePreview?.dataset.previewSrc || tile?.dataset.heroSrc || '',
      fit: activePreview?.dataset.previewFit || tile?.dataset.heroFit || 'cover',
      moodPrimary: tile?.dataset.moodPrimary,
      moodSecondary: tile?.dataset.moodSecondary,
    }
  }

  function syncBackdropAndWidgets() {
    const activeTile = tiles[selectedProject]
    const hero = getActiveHeroForStage(selectedProject)
    backdrop.update({
      ...hero,
      visible: entered && currentPanel === 0,
    })
    guild.syncVisibility(entered && currentPanel === 0 && activeTile?.dataset.projectId === 'agent-guild')
    audio.setMood(selectedProject)
  }

  // Wire bottom PS5 preview cards to crossfade the full-bleed hero backdrop and sync the full preview showcase.
  for (let s = 0; s < stages.length; s++) {
    const stage = stages[s]
    const cards = Array.from(stage.querySelectorAll('.preview-card'))
    const openLink = stage.querySelector('[data-open-screenshot]')
    const showcaseImg = stage.querySelector('[data-showcase-img]')
    const showcaseLabel = stage.querySelector('[data-showcase-label]')
    const showcaseCounter = stage.querySelector('[data-showcase-counter]')
    const showcaseOpen = stage.querySelector('[data-showcase-open]')
    const scrollCue = stage.querySelector('[data-preview-scroll-cue]')
    const bottomStrip = stage.querySelector('.ps5-bottom-strip')

    for (let c = 0; c < cards.length; c++) {
      cards[c].addEventListener('click', () => {
        const prevIdx = cards.findIndex(card => card.classList.contains('is-active'))
        if (prevIdx !== c) audio.playTick(c - prevIdx)
        for (let k = 0; k < cards.length; k++) {
          const active = k === c
          cards[k].classList.toggle('is-active', active)
          cards[k].setAttribute('aria-pressed', active ? 'true' : 'false')
        }
        const nextSrc = cards[c].dataset.previewSrc || ''
        const nextLabel = cards[c].dataset.previewLabel || ''
        if (openLink && nextSrc) {
          openLink.href = nextSrc
        }
        if (showcaseImg && nextSrc) {
          showcaseImg.alt = stage.dataset.projectTitle ? `${stage.dataset.projectTitle} — ${nextLabel}` : nextLabel
          if (showcaseImg.getAttribute('src') !== nextSrc) {
            showcaseImg.src = nextSrc
            if (!reducedMotion) {
              showcaseImg.classList.remove('is-swapping')
              void showcaseImg.offsetWidth
              showcaseImg.classList.add('is-swapping')
            }
          }
        }
        if (showcaseLabel) showcaseLabel.textContent = nextLabel
        if (showcaseCounter) showcaseCounter.textContent = `${c + 1} / ${cards.length}`
        if (showcaseOpen && nextSrc) showcaseOpen.href = nextSrc
        if (s === selectedProject) syncBackdropAndWidgets()
      })
    }

    scrollCue?.addEventListener('click', () => {
      if (!workPanel || !bottomStrip) return
      const behavior = reducedMotion ? 'auto' : 'smooth'
      if (isPreviewRevealed) {
        audio.playTick(-1)
        workPanel.scrollTo({ top: 0, behavior })
      } else {
        audio.playTick(1)
        const targetTop = computePreviewRevealTop({
          currentScrollTop: workPanel.scrollTop,
          panelTop: workPanel.getBoundingClientRect().top,
          stripTop: bottomStrip.getBoundingClientRect().top,
          topOffset: 10,
        })
        workPanel.scrollTo({ top: targetTop, behavior })
      }
    })
  }

  function selectProject(nextIndex, { focusTile = false, silent = false } = {}) {
    const total = tiles.length
    if (!total) return
    const prev = selectedProject
    const idx = (nextIndex + total) % total
    if (idx === prev && !focusTile) return
    selectedProject = idx
    if (!silent && idx !== prev) audio.playTick(nextIndex - prev)

    for (let i = 0; i < total; i++) {
      const active = i === selectedProject
      tiles[i].classList.toggle('is-selected', active)
      tiles[i].setAttribute('aria-selected', active ? 'true' : 'false')
      tiles[i].tabIndex = active ? 0 : -1

      const stage = stages[i]
      if (stage) {
        stage.hidden = !active
        stage.classList.toggle('is-entering', active)
      }
    }

    const fullTitle = tiles[selectedProject].dataset.fullTitle || ''
    if (railTitleEl) railTitleEl.textContent = fullTitle
    if (projectStatusEl) projectStatusEl.textContent = `Selected project: ${fullTitle}`

    if (workPanel) workPanel.scrollTop = 0
    tiles[selectedProject].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
    if (focusTile) tiles[selectedProject].focus({ preventScroll: true })
    syncWorkMetrics()
    syncWorkScroll()
    syncBackdropAndWidgets()
  }

  for (let i = 0; i < tiles.length; i++) {
    tiles[i].addEventListener('click', () => selectProject(i))
    tiles[i].addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      let next
      if (event.key === 'ArrowRight') next = selectedProject + 1
      else if (event.key === 'ArrowLeft') next = selectedProject - 1
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = tiles.length - 1
      if (next !== undefined) {
        event.preventDefault()
        event.stopPropagation()
        selectProject(next, { focusTile: true })
      }
    })
  }

  function measureHeaderPortrait() {
    if (!headerPortrait) return null
    const rect = headerPortrait.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      radius: rect.width / 2 + 5,
    }
  }

  function syncScreenVisibility() {
    if (entered) {
      root.dataset.entered = 'true'
      if (welcomeScreen) {
        welcomeScreen.inert = true
        welcomeScreen.setAttribute('aria-hidden', 'true')
      }
      if (consoleShell) {
        consoleShell.inert = false
        consoleShell.setAttribute('aria-hidden', 'false')
      }
    } else {
      delete root.dataset.entered
      if (welcomeScreen) {
        welcomeScreen.inert = false
        welcomeScreen.setAttribute('aria-hidden', 'false')
      }
      if (consoleShell) {
        consoleShell.inert = true
        consoleShell.setAttribute('aria-hidden', 'true')
      }
    }
    if (entered && currentPanel === 0) syncWorkMetrics()
    syncWorkScroll()
    syncBackdropAndWidgets()
  }

  function goToPanel(nextIndex, { updateHash = true, instant = false, silent = false } = {}) {
    const prev = currentPanel
    const clamped = Math.max(0, Math.min(SECTION_HASHES.length - 1, nextIndex))
    currentPanel = clamped
    if (!silent && clamped !== prev) audio.playTab(clamped)

    if (panelTrack) {
      if (instant) panelTrack.classList.add('is-instant')
      panelTrack.style.setProperty('--panel', String(clamped))
      if (instant) {
        void panelTrack.offsetWidth
        panelTrack.classList.remove('is-instant')
      }
    }

    for (let i = 0; i < tabButtons.length; i++) {
      const active = i === clamped
      tabButtons[i].classList.toggle('is-active', active)
      tabButtons[i].setAttribute('aria-current', active ? 'page' : 'false')
    }
    for (let i = 0; i < dotButtons.length; i++) {
      const active = i === clamped
      dotButtons[i].classList.toggle('is-active', active)
      dotButtons[i].setAttribute('aria-current', active ? 'step' : 'false')
    }
    if (panelPrev) panelPrev.disabled = clamped === 0
    if (panelNext) panelNext.disabled = clamped === SECTION_HASHES.length - 1
    if (panelStatus) {
      panelStatus.textContent = `Section ${clamped + 1} of ${SECTION_LABELS.length}: ${SECTION_LABELS[clamped]}`
    }

    if (updateHash && entered) {
      const nextHash = `#${SECTION_HASHES[clamped]}`
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash)
      }
    }
    if (entered && clamped === 0) syncWorkMetrics()
    syncWorkScroll()
    syncBackdropAndWidgets()
  }

  let customAccounts = loadCustomAccounts()
  let activeAccount = DEFAULT_ACCOUNT

  function applyHeaderAccount(account) {
    activeAccount = account || DEFAULT_ACCOUNT
    if (headerProfileText) headerProfileText.textContent = activeAccount.name
    if (headerProfile) headerProfile.title = activeAccount.name
    if (activeAccount.builtIn) {
      if (headerPortraitImg) headerPortraitImg.hidden = false
      if (headerPortraitInitials) headerPortraitInitials.hidden = true
      if (headerPortrait) headerPortrait.style.removeProperty('--account-color')
    } else {
      if (headerPortraitImg) headerPortraitImg.hidden = true
      if (headerPortraitInitials) {
        headerPortraitInitials.textContent = activeAccount.initials
        headerPortraitInitials.hidden = false
      }
      if (headerPortrait) headerPortrait.style.setProperty('--account-color', activeAccount.color)
    }
  }

  function setHighlightedCard(card) {
    if (!accountRow || !card) return
    for (const el of accountRow.querySelectorAll('.account-card')) {
      el.classList.toggle('is-active', el === card)
    }
    if (activeMetaEl) {
      if (card.dataset.accountAction === 'add') {
        activeMetaEl.textContent = 'Create a local guest profile to browse as yourself.'
      } else {
        activeMetaEl.textContent = card.dataset.accountMeta || 'Guest profile — Exploring Ahmad Zamir’s portfolio'
      }
    }
  }

  function renderCustomAccounts() {
    if (!accountRow) return
    for (const old of accountRow.querySelectorAll('[data-custom-slot]')) {
      old.remove()
    }
    for (const acc of customAccounts) {
      const slot = document.createElement('div')
      slot.className = 'account-slot is-custom'
      slot.setAttribute('role', 'listitem')
      slot.dataset.customSlot = acc.id

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'account-card'
      btn.dataset.accountId = acc.id
      btn.dataset.accountName = acc.name
      btn.dataset.accountMeta = `${acc.name} · Guest profile — Exploring Ahmad Zamir’s portfolio`
      btn.setAttribute('aria-label', `Enter as ${acc.name}`)
      btn.style.setProperty('--account-color', acc.color)

      const avatar = document.createElement('span')
      avatar.className = 'account-avatar account-avatar-monogram'
      avatar.setAttribute('aria-hidden', 'true')
      avatar.textContent = acc.initials

      const nameSpan = document.createElement('span')
      nameSpan.className = 'account-name'
      nameSpan.textContent = acc.name

      btn.append(avatar, nameSpan)
      btn.addEventListener('pointerenter', () => setHighlightedCard(btn))
      btn.addEventListener('focus', () => setHighlightedCard(btn))
      btn.addEventListener('click', () => {
        applyHeaderAccount(acc)
        enterConsole()
      })

      const removeBtn = document.createElement('button')
      removeBtn.type = 'button'
      removeBtn.className = 'account-remove'
      removeBtn.setAttribute('aria-label', `Remove ${acc.name}`)
      removeBtn.title = `Remove ${acc.name}`
      removeBtn.textContent = '×'
      removeBtn.addEventListener('click', event => {
        event.stopPropagation()
        customAccounts = removeAccount(customAccounts, acc.id)
        saveCustomAccounts(customAccounts)
        if (activeAccount.id === acc.id) applyHeaderAccount(DEFAULT_ACCOUNT)
        renderCustomAccounts()
        audio.playTick(-1)
        if (ahmadCard) {
          setHighlightedCard(ahmadCard)
          ahmadCard.focus({ preventScroll: true })
        }
      })

      slot.append(btn, removeBtn)
      accountRow.append(slot)
    }
  }

  function openAddDialog() {
    if (!addDialog) return
    addDialog.hidden = false
    audio.playClick()
    if (newNameInput) {
      newNameInput.value = ''
      newNameInput.focus({ preventScroll: true })
    }
  }

  function closeAddDialog(restoreFocus = true) {
    if (!addDialog || addDialog.hidden) return
    addDialog.hidden = true
    if (restoreFocus) addAccountBtn?.focus({ preventScroll: true })
  }

  function enterConsole() {
    if (entered) return
    closeAddDialog(false)
    entered = true
    audio.playEnter()
    syncScreenVisibility()
    goToPanel(currentPanel, { updateHash: true, instant: true, silent: true })
    particles?.enterConsole()
    consoleMain?.focus({ preventScroll: true })
  }

  function returnToWelcome() {
    if (!entered) return
    entered = false
    audio.playReturn()
    syncScreenVisibility()
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    particles?.returnToWelcome()
    const targetCard = accountRow?.querySelector(`[data-account-id="${activeAccount.id}"]`) || ahmadCard
    if (targetCard) {
      setHighlightedCard(targetCard)
      targetCard.focus({ preventScroll: true })
    }
  }

  function syncBattleVisibility() {
    if (moonBattle) {
      moonBattle.classList.toggle('is-paused', reducedMotion || document.hidden)
    }
  }

  renderCustomAccounts()
  applyHeaderAccount(DEFAULT_ACCOUNT)
  syncScreenVisibility()
  goToPanel(currentPanel, { updateHash: false, instant: true, silent: true })
  syncWorkMetrics()
  syncWorkScroll()
  syncBattleVisibility()

  workPanel?.addEventListener(
    'scroll',
    () => {
      if (scrollRaf) return
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0
        syncWorkScroll()
      })
    },
    { passive: true },
  )

  if (typeof ResizeObserver !== 'undefined' && workPanel) {
    const workResizeObserver = new ResizeObserver(() => {
      syncWorkMetrics()
      syncWorkScroll()
    })
    workResizeObserver.observe(workPanel)
    if (railWrap) workResizeObserver.observe(railWrap)
  }

  if (!entered && ahmadCard) {
    setHighlightedCard(ahmadCard)
    ahmadCard.focus({ preventScroll: true })
  }

  addAccountBtn?.addEventListener('pointerenter', () => setHighlightedCard(addAccountBtn))
  addAccountBtn?.addEventListener('focus', () => setHighlightedCard(addAccountBtn))
  addAccountBtn?.addEventListener('click', openAddDialog)

  ahmadCard?.addEventListener('pointerenter', () => setHighlightedCard(ahmadCard))
  ahmadCard?.addEventListener('focus', () => setHighlightedCard(ahmadCard))
  ahmadCard?.addEventListener('click', () => {
    applyHeaderAccount(DEFAULT_ACCOUNT)
    enterConsole()
  })

  cancelAddBtn?.addEventListener('click', () => {
    audio.playTick(-1)
    closeAddDialog(true)
  })

  addDialog?.addEventListener('click', event => {
    if (event.target === addDialog) closeAddDialog(true)
  })

  addForm?.addEventListener('submit', event => {
    event.preventDefault()
    const formData = new FormData(addForm)
    const created = createAccount(formData.get('name'), formData.get('color'))
    if (!created) return
    customAccounts = [...customAccounts.slice(-5), created]
    saveCustomAccounts(customAccounts)
    renderCustomAccounts()
    closeAddDialog(false)
    audio.playClick()
    const newCard = accountRow?.querySelector(`[data-account-id="${created.id}"]`)
    if (newCard) {
      setHighlightedCard(newCard)
      newCard.focus({ preventScroll: true })
    }
  })

  welcomeScreen?.addEventListener('keydown', event => {
    if (entered) return
    if (event.key === 'Escape' && addDialog && !addDialog.hidden) {
      event.preventDefault()
      closeAddDialog(true)
      return
    }
    if (addDialog && !addDialog.hidden) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const cards = Array.from(accountRow?.querySelectorAll('.account-card') || [])
      if (!cards.length) return
      event.preventDefault()
      const currentIdx = Math.max(0, cards.findIndex(c => c.classList.contains('is-active')))
      const dir = event.key === 'ArrowRight' ? 1 : -1
      const nextCard = cards[(currentIdx + dir + cards.length) % cards.length]
      audio.playTick(dir)
      setHighlightedCard(nextCard)
      nextCard.focus({ preventScroll: true })
    }
  })

  welcomeReturn?.addEventListener('click', returnToWelcome)

  for (const btn of document.querySelectorAll('.btn-primary')) {
    btn.addEventListener('click', () => audio.playClick())
  }

  for (const el of document.querySelectorAll('[data-panel-target]')) {
    el.addEventListener('click', () => {
      const target = Number(el.dataset.panelTarget || 0)
      if (!entered) enterConsole()
      goToPanel(target)
    })
  }

  panelPrev?.addEventListener('click', () => goToPanel(currentPanel - 1))
  panelNext?.addEventListener('click', () => goToPanel(currentPanel + 1))
  document.addEventListener('visibilitychange', syncBattleVisibility)

  window.addEventListener('hashchange', () => {
    const idx = hashToPanel(window.location.hash)
    if (idx !== -1) {
      if (!entered) enterConsole()
      goToPanel(idx, { silent: true })
    }
  })

  window.addEventListener('keydown', event => {
    if (!entered || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return
    }
    const target = event.target
    if (
      target instanceof Element
      && target.closest('input, textarea, select, [contenteditable="true"], .project-rail, .preview-strip')
    ) {
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goToPanel(currentPanel + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goToPanel(currentPanel - 1)
    }
  })

  let touchStartX = 0
  let touchStartY = 0
  let trackingSwipe = false

  consoleMain?.addEventListener(
    'touchstart',
    event => {
      if (!entered || event.touches.length !== 1) return
      const target = event.target
      if (target instanceof Element && target.closest('.project-rail, .preview-strip, .polling-pad, .guild-live-canvas')) {
        return
      }
      touchStartX = event.touches[0].clientX
      touchStartY = event.touches[0].clientY
      trackingSwipe = true
    },
    { passive: true },
  )

  consoleMain?.addEventListener(
    'touchend',
    event => {
      if (!trackingSwipe || !event.changedTouches.length) return
      trackingSwipe = false
      const dx = event.changedTouches[0].clientX - touchStartX
      const dy = event.changedTouches[0].clientY - touchStartY
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        goToPanel(currentPanel + (dx < 0 ? 1 : -1))
      }
    },
    { passive: true },
  )

  const scheduleIdle = window.requestIdleCallback || (cb => window.setTimeout(cb, 80))
  scheduleIdle(() => {
    moonBattle?.classList.add('is-sprite-ready')
    if (canvas) {
      particles = initParticleField(canvas, {
        initialPaused: reducedMotion,
        initialEntered: entered,
        targetEl: headerPortrait,
        getTarget: measureHeaderPortrait,
      })
    }
  })
}

setupConsole()
