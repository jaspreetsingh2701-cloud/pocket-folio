import { useState } from 'react'
import { ArrowLeft, Download, Eye, EyeOff, Share2 } from 'lucide-react'
import type { WalletField } from './mobileData'

interface Props { fields: WalletField[]; onClose: () => void; onCopy: () => void }

const groups = [
  { title: 'ID', ids: ['full-name', 'pan', 'aadhaar', 'mobile', 'address'] },
  { title: 'Work', ids: ['company', 'joining-date', 'previous-company', 'last-working-day'] },
  { title: 'Pay', ids: ['ctc', 'basic', 'hra', 'previous-ctc'] },
  { title: 'PF', ids: ['uan', 'old-member-id', 'new-member-id', 'ifsc'] },
]

export function MobileProfile({ fields, onClose, onCopy }: Props) {
  const [revealed, setRevealed] = useState(false)
  return (
    <main className="mobile-content profile-screen">
      <div className="profile-heading"><button onClick={onClose} aria-label="Close profile"><ArrowLeft size={19} /></button><div><span>YOUR DETAILS</span><h1>One-page profile</h1></div></div>
      {groups.map((group) => <section className="profile-group" key={group.title}><h2>{group.title}</h2><div className="profile-fields">{group.ids.map((id) => {
        const field = fields.find((item) => item.id === id)
        if (!field) return null
        const value = field.sensitive && !revealed ? field.value.replace(/\S(?=.{4})/g, '•') : field.value
        return <div className="profile-field" key={field.id}><small>{field.label}</small><strong>{value}</strong></div>
      })}</div></section>)}
      <button className="profile-secondary" onClick={() => setRevealed((value) => !value)}>{revealed ? <EyeOff size={17} /> : <Eye size={17} />}{revealed ? 'Mask sensitive details' : 'Show full ID numbers'}</button>
      <button className="profile-primary" onClick={onCopy}><Share2 size={17} /> Copy profile</button>
      <p className="profile-disclaimer"><Download size={13} /> PDF export will be connected in a later milestone.</p>
    </main>
  )
}
