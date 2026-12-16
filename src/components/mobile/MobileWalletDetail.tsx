import { ArrowLeft, Check, Copy, Plus } from 'lucide-react'
import { useState } from 'react'
import type { Wallet, WalletField } from './mobileData'

interface Props {
  wallet: Wallet
  selectedFields: string[]
  onToggle: (field: WalletField) => void
  onBack: () => void
  onCopy: () => void
}

export function MobileWalletDetail({ wallet, selectedFields, onToggle, onBack, onCopy }: Props) {
  const [revealed, setRevealed] = useState<string[]>([])
  const fields = wallet.fields
  return (
    <main className="mobile-content detail-screen">
      <div className={`detail-card wallet-${wallet.tone}`}>
        <div className="detail-top"><button onClick={onBack} aria-label="Put back"><ArrowLeft size={20} /> Put back</button><strong>{wallet.id}</strong></div>
        <p className="detail-owner">{wallet.owner}</p>
        <p className="detail-prompt">Tap what you need</p>
        <div className="detail-fields">{fields.map((field) => {
          const picked = selectedFields.includes(field.id)
          const isRevealed = revealed.includes(field.id)
          const masked = field.sensitive && !isRevealed ? field.value.replace(/\S(?=.{4})/g, '•') : field.value
          return <button key={field.id} className={picked ? 'detail-field picked' : 'detail-field'} onClick={() => onToggle(field)}>
            <span><small>{field.label}</small><strong>{masked}</strong></span>
            {picked ? <Check size={19} /> : <Plus size={18} />}
          </button>
        })}</div>
        <p className="privacy-hint">Sensitive values stay masked in this preview.</p>
      </div>
      <div className="detail-actions"><button onClick={() => setRevealed(fields.filter((field) => field.sensitive).map((field) => field.id))}>Reveal here</button><button className="detail-copy" onClick={onCopy}><Copy size={16} /> Copy picked</button></div>
    </main>
  )
}
