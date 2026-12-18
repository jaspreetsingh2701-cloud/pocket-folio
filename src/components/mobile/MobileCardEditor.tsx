import { useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import type { Wallet } from './mobileData'

const themes = [
  { id: 'sky', label: 'Sky', color: 'linear-gradient(135deg,#a9f4f4,#d9dfff)' },
  { id: 'pink', label: 'Pink', color: 'linear-gradient(135deg,#ffd1ec,#f4d7fa)' },
  { id: 'yellow', label: 'Yellow', color: 'linear-gradient(135deg,#fff0b2,#ffe1c9)' },
  { id: 'mint', label: 'Mint', color: 'linear-gradient(135deg,#c9ffc9,#d8f6e8)' },
  { id: 'lavender', label: 'Lavender', color: 'linear-gradient(135deg,#e2d4ff,#c7b6f4)' },
  { id: 'blue', label: 'Blue', color: 'linear-gradient(135deg,#bde7ff,#91ccee)' },
]

interface Props { wallet?: Wallet; owner: string; categories: string[]; onSave: (title: string, tone: string, category: string) => void; onCancel: () => void }

export function MobileCardEditor({ wallet, owner, categories, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(wallet?.title ?? '')
  const [tone, setTone] = useState(wallet?.tone ?? 'sky')
  const [category, setCategory] = useState(wallet?.category ?? 'Personal')
  return (
    <main className="mobile-content card-editor-screen">
      <div className="editor-heading mockup-editor-heading"><button onClick={onCancel} aria-label="Go back"><ArrowLeft size={18} /></button><div><span>CUSTOMISE YOUR CARD</span><h1>{wallet ? 'Edit Card / Customise' : 'Create a card'}</h1></div><small>1.00 sec</small></div>
      <section className={`card-editor-preview wallet-${tone}`}><strong>{title.trim() || 'Your new card'}</strong><span>{wallet?.owner ?? owner}</span></section>
      <label className="form-label">Card name<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Travel" /></label>
      <label className="form-label">Category<select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      <div className="card-theme-heading">Card colour</div>
      <div className="card-theme-grid">{themes.map((theme) => <button key={theme.id} className={tone === theme.id ? 'theme-choice selected' : 'theme-choice'} onClick={() => setTone(theme.id)} aria-label={`${theme.label} theme`} aria-pressed={tone === theme.id}>
        <span style={{ background: theme.color }} />{tone === theme.id && <Check size={15} />}
      </button>)}</div>
      <p className="editor-hint">Choose a colour and name. You can add or edit the card details next.</p>
      <button className="save-form-button card-editor-save" onClick={() => title.trim() && onSave(title.trim(), tone, category)}>{wallet ? 'Save card changes' : 'Create card'}</button>
    </main>
  )
}
