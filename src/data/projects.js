export const profile = {
  name: 'Ahmad Zamir',
  role: 'Computer Science student at UiTM',
  location: 'Malaysia',
  github: 'https://github.com/ahmadzamir1403',
  linkedin: 'https://www.linkedin.com/in/ahmad-zamir-823105232',
  emailAddress: 'ahmadzamir1403@gmail.com',
  emailUrl: 'https://mail.google.com/mail/?view=cm&fs=1&to=ahmadzamir1403%40gmail.com',
  whatsappUrl: 'https://wa.me/60132418482',
}

export const projects = [
  {
    id: 'logbook',
    title: 'Internship Logbook',
    shortTitle: 'Logbook',
    category: 'Full-Stack Application',
    year: '2026',
    tileAccent: '#d4a96a',
    tileIcon: 'book',
    mood: { primaryRgb: '212, 169, 106', secondaryRgb: '82, 118, 168' },
    summary:
      'Full-stack internship journal for daily placement entries, temporary supervisor review & signature links, an in-browser PDF toolkit, and a hosted MCP endpoint for AI auto-import.',
    highlights: [
      'Hosted Streamable HTTP MCP server (/api/mcp) with revocable SHA-256 API tokens for Cursor, Claude, and Codex auto-import',
      'Temporary read-only supervisor review links with row selection, remarks, and signature capture',
      'Client-side PDF export, pdfjs-dist import review, Cut & Stitch page editor, and Word-to-PDF conversion',
      'AES-256-GCM encryption at rest for photos & signatures, EXIF/GPS stripping, and Auth0 + Neon Postgres/Drizzle',
    ],
    tags: ['Next.js 16', 'TypeScript', 'PostgreSQL', 'Drizzle', 'Auth0', 'MCP'],
    url: 'https://logbook-coral-sigma.vercel.app',
    actionLabel: 'Open live app',
    screenshots: [
      {
        src: '/projects/logbook-home.webp',
        thumb: '/projects/logbook-home-thumb.webp',
        label: 'Landing',
      },
      {
        src: '/projects/logbook-workspace.webp',
        thumb: '/projects/logbook-workspace-thumb.webp',
        label: 'Workspace',
      },
      {
        src: '/projects/logbook-entries.webp',
        thumb: '/projects/logbook-entries-thumb.webp',
        label: 'Daily entries',
      },
      {
        src: '/projects/logbook-pdf.webp',
        thumb: '/projects/logbook-pdf-thumb.webp',
        label: 'PDF tools',
      },
      {
        src: '/projects/logbook-add-entry.webp',
        thumb: '/projects/logbook-add-entry-thumb.webp',
        label: 'Add a day',
      },
    ],
  },
  {
    id: 'gh-board',
    title: 'gh-board',
    shortTitle: 'gh-board',
    category: 'Desktop Workspace',
    year: '2026',
    tileAccent: '#8bb4df',
    tileIcon: 'kanban',
    mood: { primaryRgb: '76, 134, 224', secondaryRgb: '42, 72, 122' },
    summary:
      'Local-first dark-mode Kanban desktop app for managing GitHub Issues across multiple repositories with optimistic drag-and-drop and background sync.',
    highlights: [
      'Bundled SQLite cache and persistent outbox queue with automatic retry and rollback',
      'Syncs with GitHub Projects v2 (GraphQL), repository labels (REST), or hybrid mode',
      'Multi-repo grouping, inline Markdown inspector, and Ctrl+K command palette',
    ],
    specs: [
      { label: 'Architecture', value: 'Local-first SQLite + persistent outbox' },
      { label: 'Sync modes', value: 'Projects v2 GraphQL, REST Labels, or Hybrid' },
      { label: 'Stack', value: 'Tauri v2 · Rust · React 19 · Tailwind v4' },
    ],
    tags: ['Tauri v2', 'Rust', 'React 19', 'SQLite'],
    url: 'https://github.com/ahmadzamir1403/gh-board',
    actionLabel: 'View on GitHub',
    screenshots: [
      {
        src: '/projects/gh-board-kanban.webp',
        thumb: '/projects/gh-board-kanban-thumb.webp',
        label: 'Kanban workspace',
      },
      {
        src: '/projects/gh-board-showcase.webp',
        thumb: '/projects/gh-board-showcase-thumb.webp',
        label: 'Product walkthrough',
      },
    ],
  },
  {
    id: 'resume-screener',
    title: 'Resume Screener',
    shortTitle: 'Resume AI',
    category: 'Final Year Project',
    year: '2026',
    tileAccent: '#c4ccd6',
    tileIcon: 'document',
    mood: { primaryRgb: '180, 196, 214', secondaryRgb: '88, 108, 138' },
    summary:
      'Final-year project that matches candidate résumés against job descriptions using vector embeddings, OCR document extraction, and LLM-based skills analysis.',
    highlights: [
      'Semantic similarity scoring between job descriptions and parsed résumés',
      'OCR pipeline for handling scanned PDFs alongside structured documents',
      'Express and Supabase backend storing candidate evaluations and gap summaries',
    ],
    specs: [
      { label: 'Pipeline', value: 'Vector embeddings + OCR + LLM analysis' },
      { label: 'Backend', value: 'Node.js · Express · Supabase' },
      { label: 'Context', value: 'UiTM Final-Year Project (Private repo)' },
    ],
    tags: ['Node.js', 'Express', 'Supabase', 'NLP'],
    url: 'https://mail.google.com/mail/?view=cm&fs=1&to=ahmadzamir1403%40gmail.com&su=Resume%20Screener%20FYP',
    actionLabel: 'Discuss this project',
  },
  {
    id: 'mouse-battery-taskbar',
    title: 'MouseBatteryTaskbar',
    shortTitle: 'MouseBattery',
    category: 'Native Windows Utility',
    year: '2026',
    tileAccent: '#7dc7a4',
    tileIcon: 'battery',
    mood: { primaryRgb: '66, 194, 136', secondaryRgb: '36, 86, 82' },
    summary:
      'Lightweight (~3 MB RAM) native Rust system tray utility for wireless gaming mice with live battery telemetry, 24-hour drain history, and hardware controls.',
    highlights: [
      'Direct HID communication for DPI presets, custom DPI, and 1K–8K polling rates',
      'Crisp tray battery readout with charging indicators and low/full alerts',
      'Automatic multi-mouse switching with zero game overlays',
    ],
    specs: [
      { label: 'Footprint', value: '~3 MB RAM, zero game overlays' },
      { label: 'Hardware', value: 'Direct HID · Custom DPI · 1K–8K polling' },
      { label: 'Platform', value: 'Native Windows system tray (Rust)' },
    ],
    tags: ['Rust', 'Win32', 'HID'],
    url: 'https://github.com/ahmadzamir1403/mouse-battery-taskbar',
    actionLabel: 'View on GitHub',
    screenshots: [
      {
        src: '/projects/mouse-battery-flyout.webp',
        thumb: '/projects/mouse-battery-flyout-thumb.webp',
        label: 'Quick-control flyout',
        fit: 'contain',
      },
      {
        src: '/projects/mouse-battery-tray.webp',
        thumb: '/projects/mouse-battery-tray-thumb.webp',
        label: 'Taskbar tray states',
      },
    ],
  },
  {
    id: 'agent-guild',
    title: 'Agent Guild',
    shortTitle: 'Agent Guild',
    category: 'Systems & Visualization',
    year: '2026',
    tileAccent: '#d99e6c',
    tileIcon: 'guild',
    mood: { primaryRgb: '98, 174, 116', secondaryRgb: '188, 128, 76' },
    summary:
      'Portable, zero-dependency Windows 2D pixel RPG world and read-only monitor for local Codex agents, drawn directly with native C and Win32/GDI.',
    highlights: [
      'Single executable with no browser, Electron, WebView, or Python runtime',
      'Connects read-only to the local daemon and visualizes up to 96 active agents',
      'Deterministic local game simulation showing active, waiting, and idle states',
    ],
    specs: [
      { label: 'Runtime', value: 'Zero dependencies (Native C + Win32/GDI)' },
      { label: 'Capacity', value: 'Up to 96 simultaneous pixel agents' },
      { label: 'Mode', value: 'Read-only monitor for local Codex daemon' },
    ],
    tags: ['C', 'Win32', 'GDI'],
    url: 'https://github.com/ahmadzamir1403/agent-guild',
    actionLabel: 'View on GitHub',
    screenshots: [
      {
        src: '/projects/agent-guild-world.webp',
        thumb: '/projects/agent-guild-world-thumb.webp',
        label: 'Living RPG world',
      },
      {
        src: '/projects/agent-guild-economy.webp',
        thumb: '/projects/agent-guild-economy-thumb.webp',
        label: 'Gold & auto-upgrades',
      },
      {
        src: '/projects/agent-guild-roster.webp',
        thumb: '/projects/agent-guild-roster-thumb.webp',
        label: 'Quest board roster',
      },
    ],
  },
]

export const skillGroups = [
  {
    index: '01',
    title: 'Web & Frontend',
    items: ['TypeScript', 'JavaScript', 'React', 'Next.js', 'Tailwind CSS', 'HTML / CSS'],
  },
  {
    index: '02',
    title: 'Data & Backend',
    items: ['Python', 'SQL', 'Node.js', 'Express', 'PostgreSQL', 'Supabase', 'SQLite', 'Drizzle'],
  },
  {
    index: '03',
    title: 'Systems & Desktop',
    items: ['Rust', 'Tauri v2', 'C', 'Win32 / GDI', 'Java'],
  },
  {
    index: '04',
    title: 'Automation & Tooling',
    items: ['Docker', 'MCP', 'Git', 'GitHub Actions CI/CD', 'AI-assisted workflows'],
  },
]
