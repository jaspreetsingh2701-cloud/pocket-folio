import { ArrowRight, Plus, Sparkles } from 'lucide-react'
import { quickSets, type FormTemplate, type Wallet, type WalletField } from './mobileData'

interface Props {
  userName: string
  selectedFields: WalletField[]
  cards: Wallet[]
  savedForms: FormTemplate[]
  onOpen: (wallet: Wallet) => void
  onGrabSet: (name: string) => void
  onGrabSavedForm: (form: FormTemplate) => void
  onNewForm: () => void
  onShowAllCards: () => void
  onAddCard: () => void
  onCopy: () => void
  onClear: () => void
}

export function MobileWalletHome({ userName, selectedFields, cards, savedForms, onOpen, onGrabSet, onGrabSavedForm, onNewForm, onShowAllCards, onAddCard, onCopy, onClear }: Props) {
  const visibleCards = cards.slice(0, 6)

  return (
    <main className="mobile-content mobile-home">
      <section className="mobile-greeting"><span>YOUR PERSONAL VAULT</span><h1>Everything in<br />its place.</h1><p>{userName}, your important details are always within reach.</p></section>
      <section className={`wallet-stack cards-${visibleCards.length}`} aria-label="Your wallets">
        {visibleCards.map((card) => {
          return <button key={card.id} className={`wallet-card wallet-${card.tone}`} onClick={() => onOpen(card)}>
            <span className="wallet-card-top"><strong>{card.title}</strong><span>Pull out</span></span>
            <span className="wallet-card-owner">{card.owner}</span>
          </button>
        })}
      </section>
      <section className="grab-panel">
        <div className="grab-heading"><div><Sparkles size={17} /><h2>Grab a set</h2></div><p>One tap picks everything a form asks for.</p></div>
        <div className="quick-set-grid">{quickSets.map((set) => <button key={set.name} onClick={() => onGrabSet(set.name)}>{set.name}</button>)}</div>
        {savedForms.length > 0 && <div className="saved-sets"><div className="section-heading"><h2>Saved forms</h2></div><p>Reuse a form’s fields and saved answers.</p>{savedForms.map((form) => <button key={form.id} onClick={() => onGrabSavedForm(form)}>{form.name}<span>{form.fieldIds.length + form.customFields.length} fields</span></button>)}</div>}
        <button className="new-form-button" onClick={onNewForm}><Plus size={17} /> New form</button>
        <div className="wallet-management-actions">
          <button onClick={onAddCard}><Plus size={16} /> Add a card</button>
          <button onClick={onShowAllCards}>View all {cards.length} cards <ArrowRight size={15} /></button>
        </div>
      </section>
      {selectedFields.length > 0 && <div className="picked-bar"><strong>{selectedFields.length} picked</strong><button onClick={onClear}>Clear</button><button className="picked-copy" onClick={onCopy}>Copy all</button></div>}
    </main>
  )
}
