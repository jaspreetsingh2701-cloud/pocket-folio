import { useState } from 'react'
import { Eye, EyeOff, Share2 } from 'lucide-react'
import type { WalletField } from './mobileData'

interface Props { fields: WalletField[]; onCopy: () => void; onViewEmploymentHistory: () => void }

const groups = [
  { title: 'ID', ids: ['full-name', 'pan', 'aadhaar', 'mobile', 'address'] },
  { title: 'Work', ids: ['company', 'joining-date', 'member-id'] },
  { title: 'Pay', ids: ['ctc', 'basic', 'hra', 'previous-ctc', 'ifsc'] },
  { title: 'PF', ids: ['uan'] },
]

export function MobileProfile({ fields, onCopy, onViewEmploymentHistory }: Props) {
  const [revealed, setRevealed] = useState(false)
  return (
    <main className="mobile-content profile-screen">
      {groups.map((group) => <section className="profile-group" key={group.title}><h2>{group.title}</h2><div className="profile-fields">{group.ids.map((id) => {
        const field = fields.find((item) => item.id === id)
        if (!field) return null
        const value = field.sensitive && !revealed ? field.value.replace(/\S(?=.{4})/g, '•') : field.value
        return <div className="profile-field" key={field.id}><small>{field.label}</small><strong>{value}</strong></div>
      })}</div>{group.title === 'Work' && <button className="profile-history-link" onClick={onViewEmploymentHistory}>View older employment details</button>}</section>)}
      <button className="profile-secondary" onClick={() => setRevealed((value) => !value)}>{revealed ? <EyeOff size={17} /> : <Eye size={17} />}{revealed ? 'Mask sensitive details' : 'Show full ID numbers'}</button>
      <button className="profile-primary" onClick={onCopy}><Share2 size={17} /> Export as PDF</button>
    </main>
  )
}
