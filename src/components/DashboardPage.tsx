import { useMemo, useState } from 'react'
import { categories, recentItems } from '../data/dashboard'
import { CategoriesPanel } from './CategoriesPanel'
import { PrivacyBanner } from './PrivacyBanner'
import { PrivacyTipCard } from './PrivacyTipCard'
import { QuickActionsPanel } from './QuickActionsPanel'
import { RecentItemsPanel } from './RecentItemsPanel'
import { StatsGrid } from './StatsGrid'
import { WelcomeHeader } from './WelcomeHeader'

interface DashboardPageProps {
  search: string
  onNavigate: (label: string) => void
  onNotify: (message: string) => void
}

export function DashboardPage({ search, onNavigate, onNotify }: DashboardPageProps) {
  const [showAll, setShowAll] = useState(false)
  const filteredItems = useMemo(() => recentItems.filter((item) =>
    `${item.title} ${item.subtitle} ${item.tag}`.toLowerCase().includes(search.trim().toLowerCase()),
  ), [search])

  const addInformation = () => onNotify('Your new information form is coming in the next UI milestone.')

  return (
    <div className="page-content">
      <WelcomeHeader onAddInformation={addInformation} />
      <PrivacyBanner onLearnMore={() => onNotify('Your vault is designed to keep data on your device.')} />
      <StatsGrid />
      <div className="content-grid">
        <RecentItemsPanel
          items={filteredItems}
          search={search}
          showAll={showAll}
          onViewAll={() => { setShowAll((current) => !current); onNavigate('All information') }}
          onOpenItem={(title) => onNotify(`Opening ${title} — detail view is coming soon.`)}
        />
        <CategoriesPanel onSelectCategory={onNavigate} onMore={() => onNotify('Category options are coming soon.')} />
      </div>
      <div className="bottom-grid">
        <QuickActionsPanel
          onAddInformation={addInformation}
          onUploadDocument={() => onNotify('Document upload flow is coming soon.')}
          onCreateBackup={() => onNotify('Encrypted backup setup is coming in a later milestone.')}
        />
        <PrivacyTipCard onExplore={() => onNotify('Privacy guide coming soon.')} />
      </div>
      <footer className="page-footer"><span>© 2026 Pocket Folio</span><span><i /> Your data stays on this device</span><span>Made for peace of mind <span className="heart">♥</span></span></footer>
      <span className="sr-only" aria-live="polite">{categories.length} categories available</span>
    </div>
  )
}