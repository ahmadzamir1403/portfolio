// Real-time mouse polling-rate hardware tester using pointerrawupdate / coalesced events.
export function computePollingStats(timestamps, now, windowMs = 500) {
  if (!Array.isArray(timestamps) || timestamps.length < 2) {
    return { hz: 0, intervalMs: 0 }
  }
  const cutoff = now - windowMs
  let firstIdx = 0
  while (firstIdx < timestamps.length && timestamps[firstIdx] < cutoff) {
    firstIdx += 1
  }
  const count = timestamps.length - firstIdx
  if (count < 2) {
    return { hz: 0, intervalMs: 0 }
  }
  const span = timestamps[timestamps.length - 1] - timestamps[firstIdx]
  if (span <= 0) {
    return { hz: 0, intervalMs: 0 }
  }
  const intervals = count - 1
  const intervalMs = span / intervals
  const hz = Math.round(1000 / intervalMs)
  return { hz, intervalMs: Math.round(intervalMs * 100) / 100 }
}

export function initMousePollingWidget(container) {
  if (!container) return { destroy() {} }

  const pad = container.querySelector('[data-polling-pad]')
  const hzEl = container.querySelector('[data-polling-hz]')
  const peakEl = container.querySelector('[data-polling-peak]')
  const msEl = container.querySelector('[data-polling-ms]')
  const resetBtn = container.querySelector('[data-polling-reset]')
  const canvas = container.querySelector('[data-polling-canvas]')
  const ctx = canvas?.getContext('2d')
  if (!pad || !hzEl) return { destroy() {} }

  const timestamps = []
  const history = new Array(36).fill(0)
  let peakHz = 0
  let lastPaint = 0
  let idleTimer = 0
  const maxHistory = 36

  function drawSparkline() {
    if (!canvas || !ctx) return
    const width = canvas.clientWidth || 180
    const height = canvas.clientHeight || 34
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    ctx.clearRect(0, 0, width, height)
    const scaleMax = Math.max(250, peakHz, 1000)

    ctx.beginPath()
    for (let i = 0; i < maxHistory; i++) {
      const x = (i / (maxHistory - 1)) * width
      const norm = Math.min(1, history[i] / scaleMax)
      const y = height - 3 - norm * (height - 7)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = '#42c288'
    ctx.lineWidth = 1.6
    ctx.stroke()

    ctx.lineTo(width, height)
    ctx.lineTo(0, height)
    ctx.closePath()
    const fill = ctx.createLinearGradient(0, 0, 0, height)
    fill.addColorStop(0, 'rgba(66, 194, 136, 0.28)')
    fill.addColorStop(1, 'rgba(66, 194, 136, 0)')
    ctx.fillStyle = fill
    ctx.fill()
  }

  function renderReadout(hz, intervalMs) {
    hzEl.textContent = `${hz} Hz`
    if (peakEl) peakEl.textContent = `${peakHz} Hz`
    if (msEl) msEl.textContent = intervalMs > 0 ? `${intervalMs.toFixed(2)} ms` : '—'
    history.push(hz)
    if (history.length > maxHistory) history.shift()
    drawSparkline()
  }

  function scheduleIdleReset() {
    window.clearTimeout(idleTimer)
    idleTimer = window.setTimeout(() => {
      timestamps.length = 0
      pad.classList.remove('is-measuring')
      renderReadout(0, 0)
    }, 450)
  }

  function onSample(event) {
    if (event.pointerType === 'touch') return
    const coalesced = typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : null
    const now = performance.now()
    if (coalesced && coalesced.length > 0) {
      for (let i = 0; i < coalesced.length; i++) {
        timestamps.push(coalesced[i].timeStamp || now)
      }
    } else {
      timestamps.push(event.timeStamp || now)
    }

    // Trim old samples outside 600ms window to keep array tiny.
    const cutoff = (timestamps[timestamps.length - 1] || now) - 600
    while (timestamps.length > 2 && timestamps[0] < cutoff) {
      timestamps.shift()
    }

    pad.classList.add('is-measuring')
    scheduleIdleReset()

    if (now - lastPaint < 55) return
    lastPaint = now

    const latestTime = timestamps[timestamps.length - 1] || now
    const { hz, intervalMs } = computePollingStats(timestamps, latestTime, 500)
    if (hz > peakHz && hz <= 16000) peakHz = hz
    renderReadout(hz, intervalMs)
  }

  function onReset() {
    timestamps.length = 0
    peakHz = 0
    history.fill(0)
    pad.classList.remove('is-measuring')
    renderReadout(0, 0)
  }

  const supportsRaw = 'onpointerrawupdate' in window
  const eventName = supportsRaw ? 'pointerrawupdate' : 'pointermove'
  pad.addEventListener(eventName, onSample, { passive: true })
  resetBtn?.addEventListener('click', onReset)
  drawSparkline()

  return {
    destroy() {
      window.clearTimeout(idleTimer)
      pad.removeEventListener(eventName, onSample)
      resetBtn?.removeEventListener('click', onReset)
    },
  }
}
