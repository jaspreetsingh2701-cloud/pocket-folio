import { useState } from 'react'
import {
  Archive, ArrowDownToLine, ArrowRight, Bell, BriefcaseBusiness, Check,
  ChevronDown, CircleHelp, Command, CreditCard, FileText, Fingerprint,
  FolderClosed, Grid2X2, LayoutDashboard, LockKeyhole, Menu, MoreHorizontal,
  Plus, Search, Settings2, ShieldCheck, Sparkles, UserRound, Wallet, X,
} from 'lucide-react'

type NavItem = { label: string; icon: typeof LayoutDashboard; count?: string }

const primaryNav: NavItem[] = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'All information', icon: Grid2X2, count: '24' },
  { label: 'Collections', icon: FolderClosed, count: '4' },
  { label: 'Documents', icon: FileText, count: '8' },
]
const categoryItems = [
  { label: 'Personal', icon: UserRound, color: 'lavender', count: 8 },
  { label: 'Finance', icon: Wallet, color: 'mint', count: 6 },
  { label: 'Work', icon: BriefcaseBusiness, color: 'peach', count: 5 },
  { label: 'Identity', icon: Fingerprint, color: 'blue', count: 5 },
]
const recentItems = [
  { title: 'Passport details', subtitle: 'Identity · Updated 2 days ago', icon: Fingerprint, tone: 'blue', tag: 'Identity' },
  { title: 'Current address', subtitle: 'Personal · Updated 5 days ago', icon: UserRound, tone: 'lavender', tag: 'Personal' },
  { title: 'Health insurance', subtitle: 'Finance · Updated 1 week ago', icon: ShieldCheck, tone: 'mint', tag: 'Finance' },
  { title: 'Employment details', subtitle: 'Work · Updated 2 weeks ago', icon: BriefcaseBusiness, tone: 'peach', tag: 'Work' },
]

function App() {
  const [active, setActive] = useState('Overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [toast, setToast] = useState('')

  const notify = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2400)
  }

  const filteredItems = recentItems.filter((item) =>
    (item.title + item.subtitle).toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><span /><span /><span /><span /></div>
          <span>Pocket<span className="brand-light">Folio</span></span>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={18} /></button>
        </div>

        <button className="vault-switcher" onClick={() => notify('You are viewing your personal vault.')}>
          <div className="vault-avatar">J</div>
          <div className="vault-copy"><strong>Personal vault</strong><span>Local workspace</span></div>
          <ChevronDown size={15} className="muted-icon" />
        </button>

        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {primaryNav.map(({ label, icon: Icon, count }) => (
            <button key={label} className={`nav-item ${active === label ? 'active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{count && <small>{count}</small>}
            </button>
          ))}
        </nav>

        <div className="nav-label category-label">CATEGORIES <button aria-label="Add category" onClick={() => notify('Custom categories are coming soon.')}><Plus size={14} /></button></div>
        <nav className="main-nav" aria-label="Categories">
          {categoryItems.map(({ label, icon: Icon, color, count }) => (
            <button key={label} className={`nav-item category-nav ${active === label ? 'active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false) }}>
              <span className={`category-dot ${color}`}><Icon size={14} /></span><span>{label}</span><small>{count}</small>
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="storage-card">
          <div className="storage-top"><span className="storage-icon"><LockKeyhole size={15} /></span><span>Vault storage</span><strong>24%</strong></div>
          <div className="storage-track"><span /></div>
          <p>12.4 MB <span>of 50 MB used</span></p>
        </div>
        <button className="nav-item bottom-nav" onClick={() => setActive('Settings')}><Settings2 size={18} /><span>Settings</span></button>
        <button className="nav-item bottom-nav" onClick={() => notify('Help centre is coming soon.')}><CircleHelp size={18} /><span>Help & support</span></button>
        <div className="profile-row">
          <div className="profile-avatar">JS</div>
          <div className="profile-copy"><strong>Jaspreet Singh</strong><span>Personal account</span></div>
          <MoreHorizontal size={19} className="muted-icon" />
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><span>Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong></div>
          <div className="top-actions">
            <label className="search-box"><Search size={16} /><input aria-label="Search your vault" placeholder="Search anything..." value={search} onChange={(e) => setSearch(e.target.value)} /><kbd><Command size={10} /> K</kbd></label>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => notify('You are all caught up.')}><Bell size={18} /><i /></button>
            <div className="top-divider" />
            <button className="secure-status" onClick={() => notify('Your vault is currently locked in this demo only when you leave the app.')}><span className="secure-dot" /><span>Vault secure</span><ChevronDown size={14} /></button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={13} /> YOUR PERSONAL SPACE</div><h1>Good afternoon, Jaspreet <span>✦</span></h1><p>Everything important, right where you need it.</p></div>
            <button className="primary-button" onClick={() => notify('Your new information form is coming in the next UI milestone.')}><Plus size={17} /> Add information</button>
          </section>

          <section className="privacy-banner">
            <div className="privacy-icon"><ShieldCheck size={21} /></div>
            <div className="privacy-copy"><strong>Your information stays yours.</strong><span>Your vault is stored on this device. No cloud, no accounts, no tracking.</span></div>
            <div className="privacy-proof"><span className="proof-check"><Check size={12} /></span> Local-first by design</div>
            <button className="banner-arrow" aria-label="Learn about privacy" onClick={() => notify('Your vault is designed to keep data on your device.')}><ArrowRight size={17} /></button>
          </section>

          <section className="stats-grid" aria-label="Vault summary">
            <article className="stat-card"><div className="stat-head"><span className="stat-icon lavender"><Grid2X2 size={17} /></span><span className="stat-trend">+3 this month</span></div><strong className="stat-number">24</strong><span className="stat-label">Saved information</span><div className="stat-foot"><span className="mini-bars"><i /><i /><i /><i /><i /><i /><i /></span><span>Across 4 categories</span></div></article>
            <article className="stat-card"><div className="stat-head"><span className="stat-icon mint"><FolderClosed size={17} /></span><span className="stat-note">Organised</span></div><strong className="stat-number">4</strong><span className="stat-label">Collections</span><div className="stat-foot"><span className="avatar-stack"><i>P</i><i>F</i><i>W</i></span><span>Personal, finance & more</span></div></article>
            <article className="stat-card"><div className="stat-head"><span className="stat-icon peach"><FileText size={17} /></span><span className="stat-note">Ready when needed</span></div><strong className="stat-number">8</strong><span className="stat-label">Documents</span><div className="stat-foot"><span className="document-types">PDF <i /> JPG <i /> DOC</span><span>Securely stored</span></div></article>
            <article className="stat-card"><div className="stat-head"><span className="stat-icon blue"><ShieldCheck size={17} /></span><span className="stat-note positive">All good</span></div><strong className="stat-number">100<span className="percent">%</span></strong><span className="stat-label">Vault health</span><div className="stat-foot"><span className="health-line"><i /></span><span>Everything up to date</span></div></article>
          </section>

          <div className="content-grid">
            <section className="panel recent-panel">
              <div className="panel-heading"><div><h2>Recently accessed</h2><p>Pick up right where you left off.</p></div><button className="text-button" onClick={() => { setActive('All information'); setShowAll(!showAll) }}>View all <ArrowRight size={15} /></button></div>
              <div className="recent-list">
                {(showAll ? filteredItems : filteredItems.slice(0, 4)).map(({ title, subtitle, icon: Icon, tone, tag }) => (
                  <button className="recent-row" key={title} onClick={() => notify(`Opening ${title} — detail view is coming soon.`)}>
                    <span className={`recent-icon ${tone}`}><Icon size={18} /></span><span className="recent-copy"><strong>{title}</strong><small>{subtitle}</small></span><span className="item-tag">{tag}</span><ArrowRight size={16} className="row-arrow" />
                  </button>
                ))}
                {filteredItems.length === 0 && <div className="no-results">No saved information matches “{search}”.</div>}
              </div>
            </section>

            <section className="panel categories-panel">
              <div className="panel-heading"><div><h2>Your categories</h2><p>A little order goes a long way.</p></div><button className="icon-button subtle" aria-label="More category options" onClick={() => notify('Category options are coming soon.')}><MoreHorizontal size={19} /></button></div>
              <div className="category-grid">
                {categoryItems.map(({ label, icon: Icon, color, count }) => <button className="category-card" key={label} onClick={() => setActive(label)}><span className={`category-icon ${color}`}><Icon size={19} /></span><strong>{label}</strong><small>{count} items</small><ArrowRight size={14} className="category-arrow" /></button>)}
              </div>
            </section>
          </div>

          <div className="bottom-grid">
            <section className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Common tasks, one tap away.</p></div></div><div className="quick-actions"><button onClick={() => notify('Add information flow is coming soon.')}><span className="quick-icon lavender"><Plus size={17} /></span><span><strong>Add information</strong><small>Save something new</small></span><ArrowRight size={15} /></button><button onClick={() => notify('Document upload flow is coming soon.')}><span className="quick-icon peach"><ArrowDownToLine size={17} /></span><span><strong>Upload a document</strong><small>Keep files close at hand</small></span><ArrowRight size={15} /></button><button onClick={() => notify('Encrypted backup setup is coming in a later milestone.')}><span className="quick-icon mint"><Archive size={17} /></span><span><strong>Create a backup</strong><small>Take your vault with you</small></span><ArrowRight size={15} /></button></div></section>
            <section className="tip-card"><div className="tip-orb orb-one" /><div className="tip-orb orb-two" /><div className="tip-content"><span className="tip-label"><Sparkles size={13} /> A LITTLE REMINDER</span><h2>Good privacy is<br />quiet by design.</h2><p>Your vault works offline. Your information doesn't need an account to belong to you.</p><button onClick={() => notify('Privacy guide coming soon.')}>Explore privacy <ArrowRight size={15} /></button></div><div className="tip-art"><div className="tip-shield"><ShieldCheck size={37} /></div><div className="tip-ring ring-one" /><div className="tip-ring ring-two" /></div></section>
          </div>

          <footer className="page-footer"><span>© 2026 Pocket Folio</span><span><i /> Your data stays on this device</span><span>Made for peace of mind <span className="heart">♥</span></span></footer>
        </div>
      </main>
      {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
    </div>
  )
}

export default App