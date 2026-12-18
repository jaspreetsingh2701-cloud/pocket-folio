import { ArrowDown, ArrowUp, BriefcaseBusiness, Check, Copy, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Wallet, WalletAttachment, WalletField } from './mobileData'
import { MobileAttachments } from './MobileAttachments'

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
  onMoveField: (field: WalletField, direction: -1 | 1) => void
  onAddField: () => void
  onDeleteField: (field: WalletField) => void
  onDeleteCard: () => void
  canDeleteCard: boolean
  canDeleteFields: boolean
  onAddAttachment: (field: WalletField, file: File) => void
  onDeleteAttachment: (field: WalletField, attachment: WalletAttachment) => void
  onViewEmploymentHistory: () => void
  subcards?: Wallet[]
  onAddSubcard?: () => void
  onOpenSubcard?: (wallet: Wallet) => void
  isSubcard?: boolean
}

export function MobileWalletDetail({ wallet, selectedFields, selectedCount, onToggle, onBack, onCopy, onClear, onEditCard, onEditField, onMoveField, onAddField, onDeleteField, onDeleteCard, canDeleteCard, canDeleteFields, onAddAttachment, onDeleteAttachment, onViewEmploymentHistory, subcards = [], onAddSubcard, onOpenSubcard, isSubcard = false }: Props) {
  const fields = wallet.fields
  const [revealedFieldIds, setRevealedFieldIds] = useState<string[]>([])
  return (
    <main className="mobile-content detail-screen">
      <div className={`detail-card wallet-${wallet.tone}`}>
        <div className="detail-top mockup-detail-top"><button className="mockup-back-link" onClick={onBack}>‹ ID</button><strong>{wallet.title}</strong><div>{!isSubcard && <button className="detail-edit-card" onClick={onEditCard}>Edit card</button>}<button onClick={onBack}>Close</button></div></div>
        <p className="detail-owner">{wallet.owner}</p>
        {!isSubcard && <section className="nested-card-section"><div className="nested-card-heading"><strong>{wallet.id === 'work' ? 'Employment records' : 'Inside this card'}</strong>{onAddSubcard && <button onClick={onAddSubcard}><Plus size={14} /> Add</button>}</div>{subcards.length ? subcards.map((card) => <button className={`nested-card-row wallet-${card.tone}`} key={card.id} onClick={() => onOpenSubcard?.(card)}><span><strong>{card.title}</strong><small>{card.fields.length} saved fields</small></span><Plus size={16} /></button>) : <p className="nested-card-empty">Create a subcard to group related details.</p>}</section>}
        <div className="mockup-detail-heading"><div><span>YOUR SAVED INFORMATION</span><h2>All Details</h2></div><button type="button" onClick={() => window.print()}>Export PDF</button></div><p className="detail-prompt">Select details to copy</p>
        <div className="detail-fields">{fields.filter((field) => field.id !== 'member-id' || fields.find((item) => item.id === 'has-uan')?.value === 'Yes').map((field) => {
          const picked = selectedFields.includes(field.id)
          return <div key={field.id} className="detail-field-group"><div className="detail-field-row">
            <button className={picked ? 'detail-field picked' : 'detail-field'} onClick={() => onToggle(field)}>
              <span><small>{field.label}</small><strong>{field.sensitive && !revealedFieldIds.includes(field.id) ? (field.value.length > 4 ? field.value.replace(/\S(?=.{4})/g, '•') : '••••') : field.value}</strong></span>
              {picked ? <Check size={19} /> : <Plus size={18} />}
            </button>
            <div className="detail-field-tools">
              <button className="detail-field-edit" onClick={() => onMoveField(field, -1)} aria-label={`Move ${field.label} up`}><ArrowUp size={14} /></button>
              <button className="detail-field-edit" onClick={() => onMoveField(field, 1)} aria-label={`Move ${field.label} down`}><ArrowDown size={14} /></button>
              {field.sensitive && <button className="detail-field-edit" onClick={() => setRevealedFieldIds((current) => current.includes(field.id) ? current.filter((id) => id !== field.id) : [...current, field.id])} aria-label={revealedFieldIds.includes(field.id) ? `Hide ${field.label}` : `Reveal ${field.label}`}>{revealedFieldIds.includes(field.id) ? <EyeOff size={14} /> : <Eye size={14} />}</button>}
              <button className="detail-field-edit" onClick={() => onEditField(field)} aria-label={`Edit ${field.label}`}><Pencil size={15} /></button>
              {canDeleteFields && wallet.id !== 'work' && !(wallet.id === 'id' && ['full-name', 'email', 'mobile'].includes(field.id)) && !(wallet.id === 'pay' && ['ctc', 'fixed', 'variable'].includes(field.id)) && !(wallet.id === 'pf' && field.id === 'uan') && <button className="detail-field-edit detail-field-delete" onClick={() => onDeleteField(field)} aria-label={`Delete ${field.label}`}><Trash2 size={15} /></button>}
            </div>
            </div>
            {field.expiresOn && <p className={`field-expiry ${new Date(field.expiresOn + 'T00:00:00').getTime() < new Date().setHours(0, 0, 0, 0) ? 'expired' : 'upcoming'}`}>{new Date(field.expiresOn).getTime() < new Date().setHours(0, 0, 0, 0) ? 'Expired' : 'Expires'} {new Date(field.expiresOn + 'T00:00:00').toLocaleDateString()}</p>}
            <MobileAttachments fieldLabel={field.label} attachments={field.attachments ?? []} onAdd={(file) => onAddAttachment(field, file)} onDelete={(attachment) => onDeleteAttachment(field, attachment)} />
          </div>
        })}</div>
      <div className="detail-management-actions">
          <button onClick={onAddField}><Plus size={15} /> Add custom field</button>
          {canDeleteCard && <button className="detail-delete-card" onClick={onDeleteCard}><Trash2 size={15} /> Delete card</button>}
          {wallet.id === 'work' && !isSubcard && <button onClick={onViewEmploymentHistory}><BriefcaseBusiness size={15} /> View older employment details</button>}
        </div>
      </div>
      {selectedCount > 0 && <div className="picked-bar"><strong>{selectedCount} picked</strong><button onClick={onClear}>Clear</button><button className="picked-copy" onClick={onCopy}><Copy size={14} /> Copy all</button></div>}
    </main>
  )
}
