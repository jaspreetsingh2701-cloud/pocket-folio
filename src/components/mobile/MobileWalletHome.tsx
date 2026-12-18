import { ArrowRight, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { quickSets, type FormTemplate, type Wallet, type WalletField } from './mobileData'

interface Props {
  userName: string
  selectedFields: WalletField[]
  cards: Wallet[]
  savedForms: FormTemplate[]
  onOpen: (wallet: Wallet) => void
  onGrabSet: (name: string) => void
  onGrabSavedForm: (form: FormTemplate) => void
  onEditSavedForm: (form: FormTemplate) => void
  onDeleteSavedForm: (form: FormTemplate) => void
  onNewForm: () => void
  onShowAllCards: () => void
  onAddCard: () => void
  onCopy: () => void
  onClear: () => void
}

export function MobileWalletHome({ userName, selectedFields, cards, savedForms, onOpen, onGrabSet, onGrabSavedForm, onEditSavedForm, onDeleteSavedForm, onNewForm, onShowAllCards, onAddCard, onCopy, onClear }: Props) {
  const homeOrder = ['id', 'work', 'pay', 'pf']
  const visibleCards = [...cards.filter((card) => !card.archived)].sort((a, b) => {
    const pinOrder = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    if (pinOrder) return pinOrder
    const aOrder = homeOrder.indexOf(a.id)
    const bOrder = homeOrder.indexOf(b.id)
    return (aOrder < 0 ? homeOrder.length : aOrder) - (bOrder < 0 ? homeOrder.length : bOrder)
  }).slice(0, 5)

  return (
    <main className="mobile-content mobile-home">
      <section className="mobile-greeting mockup-home-greeting"><h1>{userName}’s pocket</h1><span>YOUR PERSONAL VAULT</span><p>Everything in its place.</p></section>
      <section className={`wallet-stack cards-${visibleCards.length}`} aria-label="Your wallets">
        {visibleCards.map((card) => {
          return <button key={card.id} className={`wallet-card wallet-${card.tone}`} onClick={() => onOpen(card)}>
            <span className="wallet-card-top"><strong>{card.title}</strong><span>{card.pinned ? '★ Pinned' : 'Pull out'}</span></span>
            <span className="wallet-card-owner">{card.category ?? "Personal"} · {card.fields.length + (card.subcards?.length ?? 0)} values</span>
          </button>
        })}
      </section>
      <section className="grab-panel">
        <div className="grab-heading"><div><Sparkles size={17} /><h2>Grab a set</h2></div><p>One tap picks everything a form asks for.</p></div>
        <div className="quick-set-grid">{quickSets.map((set) => <button key={set.name} onClick={() => onGrabSet(set.name)}>{set.name}</button>)}</div>
        {savedForms.length > 0 && <div className="saved-sets"><div className="section-heading"><h2>Saved forms</h2></div><p>Reuse a form’s fields and saved answers.</p>{savedForms.map((form) => <div className="saved-form-row" key={form.id}><button className="saved-form-use" onClick={() => onGrabSavedForm(form)}>{form.name}<span>{form.fieldIds.length + form.customFields.length} fields</span></button><button className="saved-form-action" onClick={() => onEditSavedForm(form)} aria-label={`Edit ${form.name}`}><Pencil size={14} /></button><button className="saved-form-action" onClick={() => onDeleteSavedForm(form)} aria-label={`Delete ${form.name}`}><Trash2 size={14} /></button></div>)}</div>}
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
