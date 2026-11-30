import type { ReactNode } from 'react'
import { Icon } from './Icon'

export type AppSection = 'home' | 'programs' | 'exercises' | 'history' | 'statistics' | 'settings'

const navigation: { id: AppSection; label: string; icon: 'home' | 'programs' | 'exercises' | 'history' | 'statistics' | 'settings'; href: string }[] = [
  { id: 'home', label: 'Головна', icon: 'home', href: '#/' },
  { id: 'programs', label: 'Тренування', icon: 'programs', href: '#/programs' },
  { id: 'exercises', label: 'Вправи', icon: 'exercises', href: '#/exercises' },
  { id: 'history', label: 'Історія', icon: 'history', href: '#/history' },
  { id: 'statistics', label: 'Статистика', icon: 'statistics', href: '#/statistics' },
  { id: 'settings', label: 'Налаштування', icon: 'settings', href: '#/settings' },
]

function Brand() {
  return <a className="brand" href="#/" aria-label="FIT TOGETHER — на головну"><span className="brand-mark">ft</span><span className="brand-name">FIT <b>TOGETHER</b></span></a>
}

export function AppShell({ activeSection, children }: { activeSection: AppSection; children: ReactNode }) {
  return <div className="app-shell">
    <aside className="sidebar"><Brand /><div className="sidebar-label">ТВІЙ ПРОСТІР</div><nav className="side-nav" aria-label="Основна навігація">{navigation.map((item) => <a key={item.id} href={item.href} className={`nav-link ${activeSection === item.id ? 'is-active' : ''}`} aria-current={activeSection === item.id ? 'page' : undefined}><Icon name={item.icon} /><span>{item.label}</span></a>)}</nav><div className="sidebar-bottom"><div className="together-mark"><Icon name="people" size={19} /><span>Рухаємося разом</span></div><span className="sidebar-version">FIT TOGETHER · 2026</span></div></aside>
    <div className="app-main"><header className="mobile-header"><Brand /><span className="mobile-tag">РУХАЙСЯ У СВОЄМУ ТЕМПІ</span></header><main className="page-wrap">{children}</main></div>
    <nav className="mobile-nav" aria-label="Мобільна навігація">{navigation.map((item) => <a key={item.id} href={item.href} className={activeSection === item.id ? 'is-active' : ''} aria-current={activeSection === item.id ? 'page' : undefined}><Icon name={item.icon} size={18} /><span>{item.label}</span></a>)}</nav>
  </div>
}
