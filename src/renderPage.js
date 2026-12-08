import { profile, projects, skillGroups } from './data/projects.js'
import { ACCOUNT_COLORS } from './components/accounts.js'

const panels = [
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Stack' },
  { id: 'contact', label: 'Contact' },
]

const arrowSvg = `<svg class="icon-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" /></svg>`

const downArrowSvg = `<svg class="strip-scroll-arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M4.5 9l3.5 3.5L11.5 9" /></svg>`

const githubIconSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.84c.85 0 1.71.11 2.51.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>`

const linkedinIconSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.94 8.5H3.56V19.5h3.38V8.5ZM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.02c0-3.04-1.62-4.46-3.78-4.46-1.74 0-2.52.96-2.96 1.63V8.5h-3.38c.04.92 0 11 0 11h3.38v-6.14c0-.33.02-.66.12-.89.26-.66.86-1.34 1.86-1.34 1.31 0 1.84 1 1.84 2.47v5.9h3.38l-.46-6.48Z"/></svg>`

const tileIconPaths = {
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5A2.5 2.5 0 0 0 4 20.5V4.5Z" /><path d="M4 18h16M8.5 6.5h7M8.5 10.5h5" />',
  kanban: '<rect x="3" y="4" width="5" height="14" rx="1.2" /><rect x="9.5" y="4" width="5" height="9" rx="1.2" /><rect x="16" y="4" width="5" height="16" rx="1.2" />',
  document: '<path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 11h6M9 15h4" />',
  battery: '<rect x="2.5" y="7" width="16.5" height="10" rx="2" /><path d="M21.5 10.5v3M11.5 9.5 9.5 12h3l-2 2.5" />',
  guild: '<path d="M12 3 19 6.5v5.5c0 4.2-2.9 7.5-7 9-4.1-1.5-7-4.8-7-9V6.5L12 3Z" /><path d="M9.5 12.2 11.2 14l3.5-3.8" />',
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function renderAtFieldOctagons() {
  return Array.from({ length: 7 }, (_, i) => {
    const scale = (1 - i * 0.12).toFixed(2)
    return `<polygon points="50,2 84,16 98,50 84,84 50,98 16,84 2,50 16,16" transform="translate(50 50) scale(${scale}) translate(-50 -50)" />`
  }).join('')
}

function createCosmosRng(seed) {
  let state = seed % 2147483647
  if (state <= 0) state += 2147483646
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

function renderWelcomeCosmos() {
  const rand = createCosmosRng(4099)
  const palette = ['#f2efe9', '#b8d0ec', '#ebd0a2']
  const staticStars = []
  const twinkleGroups = [[], [], []]
  const beacons = []

  const inCenterClear = (x, y) => x > 560 && x < 1040 && y > 300 && y < 560
  const inMoonClear = (x, y) => x > 1240 && y < 350

  for (let i = 0; i < 140; i++) {
    const x = rand() * 1600
    const y = rand() * 900
    if (inCenterClear(x, y) && rand() < 0.72) continue
    const r = (0.45 + rand() * 0.65).toFixed(2)
    const op = (0.18 + rand() * 0.56).toFixed(2)
    const fill = palette[Math.floor(rand() * palette.length)]
    staticStars.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" opacity="${op}" />`)
  }

  for (let i = 0; i < 42; i++) {
    const x = rand() * 1600
    const y = rand() * 900
    if (inCenterClear(x, y) && rand() < 0.85) continue
    const r = (0.9 + rand() * 0.85).toFixed(2)
    const op = (0.42 + rand() * 0.45).toFixed(2)
    const fill = palette[Math.floor(rand() * palette.length)]
    twinkleGroups[i % 3].push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" opacity="${op}" />`,
    )
  }

  for (let i = 0; i < 18 && beacons.length < 10; i++) {
    const x = 60 + rand() * 1480
    const y = 50 + rand() * 780
    if (inCenterClear(x, y) || inMoonClear(x, y)) continue
    const arm = 4.5 + rand() * 4.5
    const fill = palette[i % palette.length]
    const op = (0.45 + rand() * 0.35).toFixed(2)
    const cx = x.toFixed(1)
    const cy = y.toFixed(1)
    const a = arm.toFixed(1)
    beacons.push(
      `<g opacity="${op}" fill="${fill}">`
        + `<path d="M${cx} ${(y - arm).toFixed(1)} L${(x + 0.75).toFixed(1)} ${(y - 0.75).toFixed(1)} L${(x + arm).toFixed(1)} ${cy} L${(x + 0.75).toFixed(1)} ${(y + 0.75).toFixed(1)} L${cx} ${(y + arm).toFixed(1)} L${(x - 0.75).toFixed(1)} ${(y + 0.75).toFixed(1)} L${(x - arm).toFixed(1)} ${cy} L${(x - 0.75).toFixed(1)} ${(y - 0.75).toFixed(1)} Z" />`
        + `<circle cx="${cx}" cy="${cy}" r="${(Number(a) * 0.16).toFixed(2)}" />`
        + `</g>`,
    )
  }

  return `<div class="welcome-cosmos" aria-hidden="true">
    <div class="cosmos-nebula"></div>
    <div class="cosmos-band"></div>
    <svg class="cosmos-stars" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
      <g class="cosmos-static">${staticStars.join('')}</g>
      <g class="cosmos-twinkle-a">${twinkleGroups[0].join('')}</g>
      <g class="cosmos-twinkle-b">${twinkleGroups[1].join('')}</g>
      <g class="cosmos-twinkle-c">${twinkleGroups[2].join('')}</g>
      <g class="cosmos-beacons">${beacons.join('')}</g>
    </svg>
    <div class="cosmos-vignette"></div>
  </div>`
}

function renderPollingCard() {
  return `<div id="polling-meter" class="polling-card" aria-label="Live mouse polling-rate tester">
    <div class="polling-pad" data-polling-pad>
      <div class="polling-head">
        <span class="polling-title"><i class="polling-dot" aria-hidden="true"></i>Live Hz test</span>
        <button type="button" class="polling-reset" data-polling-reset>Reset</button>
      </div>
      <div class="polling-metrics">
        <div><span class="polling-val" data-polling-hz>0 Hz</span><span class="polling-sub">Now</span></div>
        <div><span class="polling-val" data-polling-peak>0 Hz</span><span class="polling-sub">Peak</span></div>
        <div><span class="polling-val" data-polling-ms>—</span><span class="polling-sub">Interval</span></div>
      </div>
      <canvas class="polling-sparkline" data-polling-canvas width="180" height="28" aria-hidden="true"></canvas>
    </div>
  </div>`
}

function renderBottomStrip(project) {
  if (project.screenshots?.length) {
    const cards = project.screenshots
      .map(
        (item, idx) => `<button
          type="button"
          class="preview-card${idx === 0 ? ' is-active' : ''}"
          data-preview-src="${escapeHtml(item.src)}"
          data-preview-fit="${escapeHtml(item.fit || 'cover')}"
          data-preview-label="${escapeHtml(item.label)}"
          aria-pressed="${idx === 0 ? 'true' : 'false'}"
        >
          <span class="preview-card-media">
            <img src="${escapeHtml(item.thumb)}" alt="" width="280" height="175" loading="lazy" decoding="async" draggable="false" />
          </span>
          <span class="preview-card-label">${escapeHtml(item.label)}</span>
        </button>`,
      )
      .join('')

    const extraCard = project.id === 'mouse-battery-taskbar' ? renderPollingCard() : ''

    return `<div class="ps5-bottom-strip">
      <div class="strip-head">
        <p class="strip-label">Previews</p>
        <button
          type="button"
          class="strip-scroll-cue"
          data-preview-scroll-cue
          aria-label="Scroll to full preview"
        >
          <span data-scroll-cue-text>Scroll for full preview</span>
          ${downArrowSvg}
        </button>
      </div>
      <div class="preview-strip" role="group" aria-label="${escapeHtml(project.title)} previews">
        ${cards}
        ${extraCard}
      </div>
    </div>`
  }

  const specCards = (project.specs || [])
    .map(
      spec => `<div class="activity-card">
        <span class="activity-label">${escapeHtml(spec.label)}</span>
        <span class="activity-value">${escapeHtml(spec.value)}</span>
      </div>`,
    )
    .join('')

  return `<div class="ps5-bottom-strip">
    <p class="strip-label">Overview</p>
    <div class="activity-strip">${specCards}</div>
  </div>`
}

function renderTile(project, index) {
  const selected = index === 0
  const icon = tileIconPaths[project.tileIcon] || tileIconPaths.document
  const firstShot = project.screenshots?.[0]
  const hasThumb = Boolean(firstShot?.thumb)
  const art = hasThumb
    ? `<span class="tile-art tile-art-photo">
        <img src="${escapeHtml(firstShot.thumb)}" alt="" width="280" height="175" loading="lazy" decoding="async" draggable="false" />
      </span>`
    : `<span class="tile-art tile-art-emblem">
        <svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>
      </span>`

  return `<button
    type="button"
    role="tab"
    id="project-tab-${escapeHtml(project.id)}"
    class="project-tile${selected ? ' is-selected' : ''}"
    style="--tile-accent: ${escapeHtml(project.tileAccent)}"
    data-project-index="${index}"
    data-project-id="${escapeHtml(project.id)}"
    data-full-title="${escapeHtml(project.title)}"
    data-mood-primary="${escapeHtml(project.mood?.primaryRgb || '212, 169, 106')}"
    data-mood-secondary="${escapeHtml(project.mood?.secondaryRgb || '82, 118, 168')}"
    data-hero-src="${escapeHtml(firstShot?.src || '')}"
    data-hero-fit="${escapeHtml(firstShot?.fit || 'cover')}"
    aria-label="${escapeHtml(project.title)}"
    aria-selected="${selected ? 'true' : 'false'}"
    aria-controls="project-stage-${escapeHtml(project.id)}"
    tabindex="${selected ? '0' : '-1'}"
  >
    ${art}
  </button>`
}

function renderPreviewShowcase(project) {
  if (!project.screenshots?.length) return ''
  const firstShot = project.screenshots[0]
  const total = project.screenshots.length

  return `<div class="preview-showcase" data-preview-showcase aria-label="${escapeHtml(project.title)} full preview">
    <div class="preview-showcase-media">
      <img
        class="preview-showcase-img"
        data-showcase-img
        src="${escapeHtml(firstShot.src)}"
        alt="${escapeHtml(`${project.title} — ${firstShot.label}`)}"
        loading="lazy"
        decoding="async"
        draggable="false"
      />
    </div>
    <div class="preview-showcase-bar">
      <div class="preview-showcase-meta">
        <span class="preview-showcase-label" data-showcase-label>${escapeHtml(firstShot.label)}</span>
        <span class="preview-showcase-counter" data-showcase-counter>1 / ${total}</span>
      </div>
      <a
        class="preview-showcase-open"
        data-showcase-open
        href="${escapeHtml(firstShot.src)}"
        target="_blank"
        rel="noreferrer"
      >Open original${arrowSvg}</a>
    </div>
  </div>`
}

function renderStagePanel(project, index) {
  const active = index === 0
  const firstShot = project.screenshots?.[0]
  const isGuild = project.id === 'agent-guild'

  const secondaryAction = isGuild
    ? `<button type="button" class="btn btn-secondary" data-guild-toggle aria-pressed="false">Live world</button>`
    : firstShot
      ? `<a class="btn btn-secondary" data-open-screenshot href="${escapeHtml(firstShot.src)}" target="_blank" rel="noreferrer">Open screenshot${arrowSvg}</a>`
      : ''

  const guildLiveStage = isGuild
    ? `<div class="guild-stage-panel" data-guild-widget hidden>
        <div class="guild-live-frame">
          <canvas class="guild-live-canvas" data-guild-canvas width="320" height="200"></canvas>
          <div class="guild-live-bar">
            <span class="guild-live-hud" data-guild-hud>3 questing · 4 gold · 1 KOs</span>
            <span class="guild-live-tip">Click clearing to spawn</span>
          </div>
        </div>
      </div>`
    : ''

  return `<article
    class="stage-panel"
    id="project-stage-${escapeHtml(project.id)}"
    role="tabpanel"
    aria-labelledby="project-tab-${escapeHtml(project.id)}"
    data-stage-index="${index}"
    data-project-id="${escapeHtml(project.id)}"
    data-project-title="${escapeHtml(project.title)}"
    ${active ? '' : 'hidden'}
  >
    <div class="stage-hero-fold">
      <div class="ps5-hero-row">
        <div class="ps5-hero-copy">
          <div class="card-meta">
            <span class="card-category">${escapeHtml(project.category)}</span>
            <span class="card-year">${escapeHtml(project.year)}</span>
          </div>
          <h3>${escapeHtml(project.title)}</h3>
          <p class="card-summary">${escapeHtml(project.summary)}</p>
          <ul class="tag-list" aria-label="Technologies">${project.tags.map(tag => `<li>${escapeHtml(tag)}</li>`).join('')}</ul>
          <div class="ps5-hero-actions">
            <a class="btn btn-primary" href="${escapeHtml(project.url)}" target="_blank" rel="noreferrer">${escapeHtml(project.actionLabel)}${arrowSvg}</a>
            ${secondaryAction}
          </div>
        </div>
        ${guildLiveStage}
      </div>
      ${renderBottomStrip(project)}
    </div>
    ${renderPreviewShowcase(project)}
  </article>`
}

export function renderPage() {
  const year = new Date().getFullYear()

  const topTabs = panels
    .map(
      (panel, index) => `<button
        type="button"
        class="console-tab${index === 0 ? ' is-active' : ''}"
        data-panel-target="${index}"
        aria-current="${index === 0 ? 'page' : 'false'}"
      >${escapeHtml(panel.label)}</button>`,
    )
    .join('')

  const footerDots = panels
    .map(
      (panel, index) => `<button
        type="button"
        class="section-dot${index === 0 ? ' is-active' : ''}"
        data-panel-target="${index}"
        aria-label="Go to ${escapeHtml(panel.label)}"
        aria-current="${index === 0 ? 'step' : 'false'}"
      ></button>`,
    )
    .join('')

  const stackHtml = skillGroups
    .map(
      group => `<div class="stack-row">
        <div class="stack-label">
          <span class="stack-index">${escapeHtml(group.index)}</span>
          <h3>${escapeHtml(group.title)}</h3>
        </div>
        <ul class="stack-items">${group.items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
      </div>`,
    )
    .join('')

  return `<div class="ps5-app" id="top">
  <div class="ps5-backdrop" aria-hidden="true">
    ${renderWelcomeCosmos()}
    <div id="ps5-mood" class="ps5-mood" style="--mood-primary: ${escapeHtml(projects[0].mood?.primaryRgb || '212, 169, 106')}; --mood-secondary: ${escapeHtml(projects[0].mood?.secondaryRgb || '82, 118, 168')}"></div>
    <div id="ps5-keyart" class="ps5-keyart">
      <div class="ps5-keyart-layer" data-keyart-slot="0"></div>
      <div class="ps5-keyart-layer" data-keyart-slot="1"></div>
      <div class="ps5-scrim"></div>
    </div>
    <div class="moon-easter-egg">
      <div class="moon-easter-egg-disc">
        <img src="/images/moon.webp" width="320" height="320" alt="" draggable="false" decoding="async" fetchpriority="low" />
        <div class="moon-battle" id="moon-battle" aria-hidden="true">
          <svg class="eva-at-field" viewBox="0 0 100 100" overflow="visible">${renderAtFieldOctagons()}</svg>
          <i class="eva-shield-hit"></i>
        </div>
      </div>
    </div>
  </div>

  <div class="particle-field" aria-hidden="true"><canvas id="particle-canvas"></canvas></div>

  <section id="welcome-screen" class="welcome-screen" aria-label="Welcome to ${escapeHtml(profile.name)}'s portfolio">
    <div class="welcome-bar">
      <span class="brand" aria-hidden="true">az<span class="brand-slash"> /</span></span>
    </div>

    <div class="welcome-center">
      <p class="mono-kicker">Select a profile</p>
      <h1>Who&#39;s exploring?</h1>

      <div id="account-row" class="account-row" role="list" aria-label="User profiles">
        <div class="account-slot" role="listitem">
          <button id="add-account-btn" type="button" class="account-card is-add" data-account-action="add" aria-label="Add User">
            <span class="account-avatar account-avatar-add" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
            </span>
            <span class="account-name">Add User</span>
          </button>
        </div>

        <div class="account-slot" role="listitem">
          <button
            id="account-ahmad"
            type="button"
            class="account-card is-active"
            data-account-id="ahmad"
            data-account-name="${escapeHtml(profile.name)}"
            data-account-meta="Computer Science · UiTM — Full-stack web, Rust/C systems &amp; AI tooling"
            aria-label="Enter as ${escapeHtml(profile.name)}"
          >
            <span class="portrait-frame account-avatar">
              <img class="portrait-img" src="/images/ahmad-zamir.webp" alt="${escapeHtml(profile.name)}" width="104" height="104" fetchpriority="high" decoding="async" />
            </span>
            <span class="account-name">${escapeHtml(profile.name)}</span>
          </button>
        </div>
      </div>

      <p id="welcome-active-meta" class="welcome-tagline">Computer Science · UiTM — Full-stack web, Rust/C systems &amp; AI tooling</p>
      <p class="welcome-hint">Select a profile to enter · ← → to switch</p>
    </div>

    <div id="add-account-dialog" class="account-dialog-backdrop" hidden>
      <div class="account-dialog" role="dialog" aria-modal="true" aria-labelledby="add-account-title">
        <p class="mono-kicker">New profile</p>
        <h2 id="add-account-title">Add User</h2>
        <form id="add-account-form" class="account-form">
          <label class="account-field">
            <span>Display name</span>
            <input id="new-account-name" name="name" type="text" maxlength="24" autocomplete="off" placeholder="e.g. Alex" required />
          </label>
          <fieldset class="account-colors">
            <legend>Avatar accent</legend>
            <div class="color-swatches">
              ${ACCOUNT_COLORS.map(
                (color, idx) => `<label class="color-swatch">
                  <input type="radio" name="color" value="${escapeHtml(color)}"${idx === 0 ? ' checked' : ''} />
                  <span style="background: ${escapeHtml(color)}" aria-label="Color ${idx + 1}"></span>
                </label>`,
              ).join('')}
            </div>
          </fieldset>
          <div class="account-form-actions">
            <button type="button" id="cancel-add-account" class="btn btn-secondary">Cancel</button>
            <button type="submit" class="btn btn-primary">Create profile</button>
          </div>
        </form>
      </div>
    </div>
  </section>

  <div id="console-shell" class="console-shell" aria-hidden="true" inert>
    <a class="skip-link" href="#console-main">Skip to content</a>

    <header class="console-header">
      <div class="shell header-inner">
        <nav class="console-tabs" aria-label="Portfolio sections">${topTabs}</nav>

        <div class="header-right">
          <a href="${escapeHtml(profile.github)}" target="_blank" rel="noreferrer" class="header-icon-link" aria-label="GitHub" title="GitHub">${githubIconSvg}</a>
          <a href="${escapeHtml(profile.linkedin)}" target="_blank" rel="noreferrer" class="header-icon-link" aria-label="LinkedIn" title="LinkedIn">${linkedinIconSvg}</a>
          <button type="button" id="header-profile" class="header-profile" data-panel-target="1" aria-label="About ${escapeHtml(profile.name)}" title="${escapeHtml(profile.name)}">
            <span id="header-portrait" class="portrait-frame header-portrait">
              <img id="header-portrait-img" class="portrait-img" src="/images/ahmad-zamir.webp" alt="" width="34" height="34" decoding="async" />
              <span id="header-portrait-initials" class="portrait-initials" hidden></span>
            </span>
            <span class="online-dot" aria-hidden="true"></span>
            <span id="header-profile-text" class="sr-only">${escapeHtml(profile.name)}</span>
          </button>
          <span id="ps5-clock" class="ps5-clock" aria-label="Local time"></span>
        </div>
      </div>
    </header>

    <main id="console-main" class="console-viewport" tabindex="-1" aria-label="Portfolio sections">
      <div id="panel-track" class="panel-track" style="--panel: 0">
        <section id="work" class="console-panel work-panel" aria-labelledby="work-title">
          <h2 id="work-title" class="sr-only">Selected work</h2>
          <div class="shell work-inner">
            <div class="ps5-rail-wrap">
              <div id="project-rail" class="project-rail" role="tablist" aria-label="Choose a featured project">
                ${projects.map((project, index) => renderTile(project, index)).join('')}
              </div>
              <p id="rail-active-title" class="rail-active-title">${escapeHtml(projects[0].title)}</p>
            </div>

            <div class="project-stage">
              ${projects.map((project, index) => renderStagePanel(project, index)).join('')}
            </div>

            <p id="project-status" class="sr-only" role="status">Selected project: ${escapeHtml(projects[0].title)}</p>
          </div>
        </section>

        <section id="about" class="console-panel" aria-labelledby="about-title">
          <div class="shell panel-centered">
            <div class="about-grid">
              <div class="about-aside">
                <p class="mono-kicker">Profile</p>
                <h2 id="about-title">About</h2>
                <dl class="fact-list">
                  <div><dt>Education</dt><dd>B.Sc. Computer Science · UiTM</dd></div>
                  <div><dt>Focus</dt><dd>Full-Stack, Data &amp; Systems</dd></div>
                  <div><dt>Location</dt><dd>${escapeHtml(profile.location)}</dd></div>
                </dl>
              </div>
              <div class="about-copy">
                <p>I&#39;m Ahmad, a Computer Science student at UiTM interested in software engineering, full-stack development, and data analysis.</p>
                <p>My work spans practical web applications like an internship logbook and an embedding-powered résumé screener, alongside native desktop utilities in Rust, Tauri, and C where low memory overhead and responsiveness matter.</p>
                <p>I regularly build repeatable automations and use AI tools across research, implementation, and debugging to move quickly while keeping codebases simple and verifiable.</p>
                <a class="inline-link" href="${escapeHtml(profile.linkedin)}" target="_blank" rel="noreferrer">Connect on LinkedIn${arrowSvg}</a>
              </div>
            </div>
          </div>
        </section>

        <section id="skills" class="console-panel" aria-labelledby="skills-title">
          <div class="shell panel-centered">
            <p class="mono-kicker">Capabilities</p>
            <h2 id="skills-title" class="panel-heading">Stack &amp; tooling</h2>
            <div class="stack-list">${stackHtml}</div>
          </div>
        </section>

        <section id="contact" class="console-panel" aria-labelledby="contact-title">
          <div class="shell panel-centered">
            <div class="contact-band">
              <div>
                <p class="mono-kicker">Available for internships &amp; collaborations</p>
                <h2 id="contact-title">Get in touch</h2>
                <a class="contact-email" href="${escapeHtml(profile.emailUrl)}" target="_blank" rel="noreferrer">${escapeHtml(profile.emailAddress)}</a>
              </div>
              <div class="contact-actions">
                <a class="btn btn-primary" href="${escapeHtml(profile.emailUrl)}" target="_blank" rel="noreferrer">Email me${arrowSvg}</a>
                <a class="btn btn-secondary" href="${escapeHtml(profile.whatsappUrl)}" target="_blank" rel="noreferrer">WhatsApp${arrowSvg}</a>
                <a class="btn btn-secondary" href="${escapeHtml(profile.github)}" target="_blank" rel="noreferrer">GitHub${arrowSvg}</a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>

    <footer class="console-footer">
      <div class="shell footer-inner">
        <div class="footer-left">
          <button type="button" id="welcome-return" class="footer-return" aria-label="Switch user profile">← Switch user</button>
          <span class="footer-copy">© ${year} ${escapeHtml(profile.name)}</span>
        </div>

        <nav class="section-pagination" aria-label="Browse portfolio sections">
          <button type="button" id="panel-prev" class="page-arrow" aria-label="Previous section" disabled>←</button>
          ${footerDots}
          <button type="button" id="panel-next" class="page-arrow" aria-label="Next section">→</button>
        </nav>
      </div>
    </footer>

    <p id="panel-status" class="sr-only" role="status">Section 1 of 4: Work</p>
  </div>
</div>`
}
