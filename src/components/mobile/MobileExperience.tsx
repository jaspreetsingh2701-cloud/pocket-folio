import { useMemo, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Copy, FileText, Fingerprint, Home, Plus, UserRound, Wallet as WalletIcon, X } from 'lucide-react'
import { MobileWalletHome } from './MobileWalletHome'
import { MobileWalletDetail } from './MobileWalletDetail'
import { MobileForms } from './MobileForms'
import { MobileProfile } from './MobileProfile'
import { quickSets, wallets, type Wallet, type WalletField } from './mobileData'
import './mobile.css'

type MobileTab = 'Home' | 'Forms' | 'Profile'

export function MobileExperience() {
  const [tab, setTab] = useState<MobileTab>('Home')
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null)
  const [selectedFields, setSelectedFields] = useState<string[]>([])
  const [showProfile, setShowProfile] = useState(false)
  const [notice, setNotice] = useState('')

  const allFields = useMemo(() => wallets.flatMap((wallet) => wallet.fields), [])
  const pickedFields = allFields.filter((field) => selectedFields.includes(field.id))

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2200)
  }

  const toggleField = (field: WalletField) => {
    setSelectedFields((current) => current.includes(field.id)
      ? current.filter((id) => id !== field.id)
      : [...current, field.id])
  }

  const copyFields = async (fields: WalletField[]) => {
    const content = fields.map((field) => `${field.label}: ${field.value}`).join('\n')
    try {
      await navigator.clipboard.writeText(content)
      notify(`${fields.length} ${fields.length === 1 ? 'field' : 'fields'} copied`)
    } catch {
      notify('Clipboard access is unavailable in this preview')
    }
  }

  const grabSet = (name: string) => {
    const set = quickSets.find((item) => item.name === name)
    if (!set) return
    setSelectedFields(set.fields)
    setTab('Home')
    notify(`${name} selected`)
  }

  const closeDetail = () => setSelectedWallet(null)

  return (
    <div className="mobile-experience">
      <div className="mobile-shell">
        <header className="mobile-header">
          <button className="mobile-wordmark" onClick={() => { setTab('Home'); closeDetail() }} aria-label="Pocket Folio home">
            <span className="mobile-brand-mark"><i /><i /><i /><i /></span>
            <span>Pocket <b>Folio</b></span>
          </button>
          <button className="mobile-all-in-one" onClick={() => setShowProfile(true)}>All in one</button>
        </header>

        {selectedWallet ? (
          <MobileWalletDetail wallet={selectedWallet} selectedFields={selectedFields} onToggle={toggleField} onBack={closeDetail} onCopy={() => copyFields(selectedWallet.fields.filter((field) => selectedFields.includes(field.id)))} />
        ) : showProfile ? (
          <MobileProfile fields={allFields} onClose={() => setShowProfile(false)} onCopy={() => copyFields(allFields)} />
        ) : tab === 'Home' ? (
          <MobileWalletHome selectedFields={pickedFields} onOpen={setSelectedWallet} onGrabSet={grabSet} onNewForm={() => setTab('Forms')} onCopy={() => copyFields(pickedFields)} onClear={() => setSelectedFields([])} />
        ) : tab === 'Forms' ? (
          <MobileForms onGrabSet={grabSet} onNotify={notify} />
        ) : (
          <MobileProfile fields={allFields} onClose={() => setTab('Home')} onCopy={() => copyFields(allFields)} />
        )}

        {!selectedWallet && !showProfile && (
          <nav className="mobile-tabbar" aria-label="Main navigation">
            <button className={tab === 'Home' ? 'active' : ''} onClick={() => setTab('Home')}><Home size={19} /><span>Home</span></button>
            <button className={tab === 'Forms' ? 'active' : ''} onClick={() => setTab('Forms')}><FileText size={19} /><span>Forms</span></button>
            <button className={tab === 'Profile' ? 'active' : ''} onClick={() => setTab('Profile')}><UserRound size={19} /><span>Profile</span></button>
          </nav>
        )}
        {notice && <div className="mobile-toast" role="status"><Check size={16} />{notice}</div>}
      </div>
    </div>
  )
}
