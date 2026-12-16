import { BriefcaseBusiness, Check, Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Wallet, WalletField } from './mobileData'

interface Props {
  wallet: Wallet
  selectedFields: string[]
  selectedCount: number
  onToggle: (field: WalletField) => void
  onBack: () => void
  onCopy: () => void
  onClear: () => void
  onEditCard: () => void
  onEditField: (field: WalletField) => void
  onAddField: () => void
  onViewEmploymentHistory: () => void
  onDeleteCard: () => void
  onDeleteField: (field: WalletField) => void
}

export function MobileWalletDetail({ wallet, selectedFields, selectedCount, onToggle, onBack, onCopy, onClear, onEditCard, onEditField, onAddField, onViewEmploymentHistory, onDeleteCard, onDeleteField }: Props) {
  const fields = wallet.fields
  return (
    <main className="mobile-content detail-screen">
      <div className={`detail-card wallet-${wallet.tone}`}>
        <div className="detail-top"><strong>{wallet.title}</strong><div><button className="detail-edit-card" onClick={onEditCard}>Edit card</button><button className="detail-delete-card" onClick={onDeleteCard} aria-label={`Delete ${wallet.title} card`}><Trash2 size={14} /> Delete</button><button onClick={onBack}>Put back</button></div></div>
        <p className="detail-owner">{wallet.owner}</p>
        <p className="detail-prompt">Tap what you need</p>
        <div className="detail-fields">{fields.map((field) => {
          const picked = selectedFields.includes(field.id)
          return <div key={field.id} className="detail-field-row">
            <button className={picked ? 'detail-field picked' : 'detail-field'} onClick={() => onToggle(field)}>
              <span><small>{field.label}</small><strong>{field.value}</strong></span>
              {picked ? <Check size={19} /> : <Plus size={18} />}
            </button>
            <div className="detail-field-tools"><button className="detail-field-edit" onClick={() => onEditField(field)} aria-label={`Edit ${field.label}`}><Pencil size={15} /></button><button className="detail-field-delete" onClick={() => onDeleteField(field)} aria-label={`Delete ${field.label}`}><Trash2 size={14} /></button></div>
          </div>
        })}</div>
        <div className="detail-management-actions">
          <button onClick={onAddField}><Plus size={15} /> Add value</button>
          {wallet.id === 'work' && <button onClick={onViewEmploymentHistory}><BriefcaseBusiness size={15} /> View older employment details</button>}
        </div>
      </div>
      {selectedCount > 0 && <div className="picked-bar"><strong>{selectedCount} picked</strong><button onClick={onClear}>Clear</button><button className="picked-copy" onClick={onCopy}><Copy size={14} /> Copy all</button></div>}
    </main>
  )
}
