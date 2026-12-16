import { ArrowUpRight, Plus, Sparkles } from 'lucide-react'
import { quickSets, type Wallet, type WalletField } from './mobileData'

interface Props {
  selectedFields: WalletField[]
  onOpen: (wallet: Wallet) => void
  onGrabSet: (name: string) => void
  onNewForm: () => void
  onCopy: () => void
  onClear: () => void
}

export function MobileWalletHome({ selectedFields, onOpen, onGrabSet, onNewForm, onCopy, onClear }: Props) {
  const cards = [
    { id: 'ID', tone: 'sky', owner: 'Aarav Sharma' },
    { id: 'Work', tone: 'pink', owner: 'Aarav Sharma' },
    { id: 'Pay', tone: 'yellow', owner: 'Aarav Sharma' },
    { id: 'PF', tone: 'mint', owner: 'Aarav Sharma' },
  ] as const

  return (
    <main className="mobile-content mobile-home">
      <div className="mobile-greeting"><span>YOUR PERSONAL VAULT</span><h1>Everything, in<br />its place.</h1><p>Your important details, always within reach.</p></div>
      <section className="wallet-stack" aria-label="Your wallets">
        {cards.map((card) => {
          const wallet = { ...card, fields: [] } as unknown as Wallet
          return <button key={card.id} className={`wallet-card wallet-${card.tone}`} onClick={() => onOpen(wallet)}>
            <span className="wallet-card-top"><strong>{card.id}</strong><span>Pull out <ArrowUpRight size={17} /></span></span>
            <span className="wallet-card-owner">{card.owner}</span>
            <span className="wallet-card-hint">Your {card.id.toLowerCase()} details</span>
          </button>
        })}
      </section>
      <section className="grab-panel">
        <div className="grab-heading"><div><Sparkles size={17} /><h2>Grab a set</h2></div><p>One tap picks everything a form asks for.</p></div>
        <div className="quick-set-grid">{quickSets.map((set) => <button key={set.name} onClick={() => onGrabSet(set.name)}>{set.name}</button>)}</div>
        <button className="new-form-button" onClick={onNewForm}><Plus size={17} /> New form</button>
      </section>
      {selectedFields.length > 0 && <div className="picked-bar"><strong>{selectedFields.length} picked</strong><button onClick={onClear}>Clear</button><button className="picked-copy" onClick={onCopy}>Copy all</button></div>}
    </main>
  )
}
