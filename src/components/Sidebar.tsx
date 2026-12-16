import {
  BriefcaseBusiness, ChevronDown, CircleHelp, FileText, Fingerprint,
  FolderClosed, Grid2X2, LayoutDashboard, LockKeyhole, MoreHorizontal,
  Plus, Settings2, ShieldCheck, UserRound, Wallet, X,
} from 'lucide-react'
import { categories, primaryNavigation } from '../data/dashboard'

interface SidebarProps {
  active: string
  isOpen: boolean
  onNavigate: (label: string) => void
  onNotify: (message: string) => void
  onClose: () => void
}

export function Sidebar({ active, isOpen, onNavigate, onNotify, onClose }: SidebarProps) {
  return (
    <>
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></div>
          <span>Pocket<span className="brand-light">Folio</span></span>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={onClose}><X size={18} /></button>
        </div>

        <button className="vault-switcher" onClick={() => onNotify('You are viewing your personal vault.')}>
          <div className="vault-avatar">J</div>
          <div className="vault-copy"><strong>Personal vault</strong><span>Local workspace</span></div>
          <ChevronDown size={15} className="muted-icon" />
        </button>

        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {primaryNavigation.map(({ label, icon: Icon, count }) => (
            <button key={label} className={`nav-item ${active === label ? 'active' : ''}`} aria-current={active === label ? 'page' : undefined} onClick={() => onNavigate(label)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{count && <small>{count}</small>}
            </button>
          ))}
        </nav>

        <div className="nav-label category-label">CATEGORIES <button aria-label="Add category" onClick={() => onNotify('Custom categories are coming soon.')}><Plus size={14} /></button></div>
        <nav className="main-nav" aria-label="Categories">
          {categories.map(({ label, icon: Icon, color, count }) => (
            <button key={label} className={`nav-item category-nav ${active === label ? 'active' : ''}`} aria-current={active === label ? 'page' : undefined} onClick={() => onNavigate(label)}>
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
        <button className="nav-item bottom-nav" onClick={() => onNavigate('Settings')}><Settings2 size={18} /><span>Settings</span></button>
        <button className="nav-item bottom-nav" onClick={() => onNotify('Help centre is coming soon.')}><CircleHelp size={18} /><span>Help & support</span></button>
        <div className="profile-row">
          <div className="profile-avatar">JS</div>
          <div className="profile-copy"><strong>Jaspreet Singh</strong><span>Personal account</span></div>
          <MoreHorizontal size={19} className="muted-icon" />
        </div>
      </aside>
      {isOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={onClose} />}
    </>
  )
}