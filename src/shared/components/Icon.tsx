import type { ReactNode } from 'react'

type IconName = 'home' | 'programs' | 'exercises' | 'history' | 'statistics' | 'settings' | 'arrow' | 'clock' | 'spark' | 'people' | 'leaf' | 'play' | 'pause' | 'check'

const paths: Record<IconName, ReactNode> = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
  programs: <><path d="M4 7h16M4 17h16" /><circle cx="8" cy="7" r="2.5" fill="currentColor" stroke="none" /><circle cx="16" cy="17" r="2.5" fill="currentColor" stroke="none" /></>,
  exercises: <><path d="M4 9v6m4-9v12m8-12v12m4-9v6M8 12h8" /></>,
  statistics: <><path d="M4 19V5m0 14h17" /><path d="m7 15 4-4 3 2 6-7" /><path d="M16 6h4v4" /></>,
  history: <><path d="M3 12a9 9 0 1 0 2.64-6.36L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a8 8 0 0 0 0-6l1.3-1-1.5-2.6-1.6.6a8 8 0 0 0-5.2-2L12 2h-3l-.4 2a8 8 0 0 0-2.3 1.3l-1.8-.6L3 7.3l1.4 1.4a8 8 0 0 0 0 6L3 16l1.5 2.6 1.8-.6a8 8 0 0 0 2.3 1.3l.4 2h3l.4-2a8 8 0 0 0 2.6-1.2l1.6.5 1.5-2.6L19.4 15Z" /></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  spark: <><path d="m12 2 1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-2.8L12 2Z" /></>,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8" /></>,
  leaf: <><path d="M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-6 8-16Z" /><path d="M4 21c2-5 6-8 12-11" /></>,
  play: <path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none" />,
  pause: <><path d="M8 5v14M16 5v14" strokeWidth="3" /></>,
  check: <path d="m5 12 4 4L19 6" strokeWidth="2.5" />,
}

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}
