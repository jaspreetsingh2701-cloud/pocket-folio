import { useState } from 'react'
import { DashboardPage } from './components/DashboardPage'
import { MobileExperience } from './components/mobile/MobileExperience'
import { InformationPage } from './components/InformationPage'
import { Sidebar } from './components/Sidebar'
import { Toast } from './components/Toast'
import { TopBar } from './components/TopBar'
import { useToast } from './hooks/useToast'
import type { Wallet } from './components/mobile/mobileData'

function App() {
  const [active, setActive] = useState('Overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const { message, notify } = useToast()

  const navigate = (label: string) => {
    setActive(label)
    setMenuOpen(false)
  }

  const isInformationPage = active === 'All information'
    || ['Personal', 'Finance', 'Work', 'Identity', 'Documents'].includes(active)

  return (
    <MobileExperience renderDesktop={({ cards, profileName }: { cards: Wallet[]; profileName: string }) => (
      <div className="app-shell">
        <Sidebar active={active} isOpen={menuOpen} onNavigate={navigate} onNotify={notify} onClose={() => setMenuOpen(false)} />
        <main className="main-area">
          <TopBar active={active} search={search} onSearchChange={setSearch} onOpenMenu={() => setMenuOpen(true)} onNotify={notify} />
          {active === 'Overview'
            ? <DashboardPage search={search} onNavigate={navigate} onNotify={notify} />
            : isInformationPage
              ? <InformationPage key={active} search={search} activeCategory={active} onNotify={notify} cards={cards} profileName={profileName} />
              : <div className="page-content"><section className="panel placeholder-panel"><h1>{active}</h1><p>This area is planned for a future UI milestone.</p></section></div>}
        </main>
        <Toast message={message} />
      </div>
    )} />
  )
}

export default App
