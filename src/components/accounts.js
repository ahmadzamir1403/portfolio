export const ACCOUNT_COLORS = ['#8bb4df', '#d4a96a', '#7dc7a4', '#d98ea8', '#b8c4d4']

export const DEFAULT_ACCOUNT = {
  id: 'ahmad',
  name: 'Ahmad Zamir',
  subtitle: 'Computer Science · UiTM',
  avatar: '/images/ahmad-zamir.webp',
  builtIn: true,
}

const STORAGE_KEY = 'az-ps5-accounts'

export function getInitials(name) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[words.length - 1][0]).toUpperCase()
}

export function createAccount(rawName, color = ACCOUNT_COLORS[0]) {
  const name = String(rawName || '').trim().slice(0, 24)
  if (!name) return null
  const safeColor = ACCOUNT_COLORS.includes(color) ? color : ACCOUNT_COLORS[0]
  return {
    id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    subtitle: 'Guest profile',
    color: safeColor,
    initials: getInitials(name),
    builtIn: false,
  }
}

export function removeAccount(accounts, id) {
  if (!Array.isArray(accounts) || id === DEFAULT_ACCOUNT.id) return accounts || []
  return accounts.filter(acc => acc && acc.id !== id && !acc.builtIn)
}

export function loadCustomAccounts() {
  if (typeof window === 'undefined' || !window.localStorage) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(item => item && typeof item.name === 'string' && item.name.trim() && item.id !== DEFAULT_ACCOUNT.id)
      .slice(0, 6)
      .map(item => ({
        id: String(item.id),
        name: item.name.trim().slice(0, 24),
        subtitle: 'Guest profile',
        color: ACCOUNT_COLORS.includes(item.color) ? item.color : ACCOUNT_COLORS[0],
        initials: getInitials(item.name),
        builtIn: false,
      }))
  } catch {
    return []
  }
}

export function saveCustomAccounts(accounts) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    const clean = (accounts || [])
      .filter(acc => acc && !acc.builtIn)
      .slice(0, 6)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean))
  } catch {
    // Ignore storage restrictions.
  }
}
