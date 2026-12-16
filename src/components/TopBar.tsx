import { Bell, ChevronDown, Command, Menu, Search } from 'lucide-react'

interface TopBarProps {
  active: string
  search: string
  onSearchChange: (value: string) => void
  onOpenMenu: () => void
  onNotify: (message: string) => void
}

export function TopBar({ active, search, onSearchChange, onOpenMenu, onNotify }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <button className="mobile-menu icon-button" aria-label="Open menu" onClick={onOpenMenu}><Menu size={20} /></button>
        <span>Workspace</span><span className="crumb-slash">/</span><strong>{active}</strong>
      </div>
      <div className="top-actions">
        <label className="search-box"><Search size={16} /><input aria-label="Search your vault" placeholder="Search anything..." value={search} onChange={(event) => onSearchChange(event.target.value)} /><kbd><Command size={10} /> K</kbd></label>
        <button className="icon-button notification-button" aria-label="Notifications" onClick={() => onNotify('You are all caught up.')}><Bell size={18} /><i /></button>
        <div className="top-divider" />
        <button className="secure-status" onClick={() => onNotify('Vault security details will be available when the vault is implemented.')}><span className="secure-dot" /><span>Vault secure</span><ChevronDown size={14} /></button>
      </div>
    </header>
  )
}