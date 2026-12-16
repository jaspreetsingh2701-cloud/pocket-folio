import { useState } from 'react'
import type { VaultSession, VaultDescriptor } from '../../security/vaultLifecycle'
import { MobileBackup } from './MobileBackup'
import { Eye, EyeOff } from 'lucide-react'
import type { WalletField } from './mobileData'

interface Props { fields: WalletField[]; session: VaultSession; onRestore: (vault: VaultDescriptor, session: VaultSession) => Promise<void>; onViewEmploymentHistory: () => void; onLock: () => void }

const groups = [
  { title: 'ID', ids: ['full-name', 'email', 'mobile', 'pan', 'aadhaar', 'driving-license', 'voter-id', 'address'] },
  { title: 'Work', ids: ['company', 'current-employer', 'joining-date', 'exit-date', 'work-location', 'work-address', 'has-uan', 'member-id', 'designation-on-exit', 'last-drawn-salary'] },
  { title: 'Pay', ids: ['ctc', 'fixed', 'variable'] },
  { title: 'EPF', ids: ['uan'] },
]

export function MobileProfile({ fields, session, onRestore, onViewEmploymentHistory, onLock }: Props) {
  const [revealed, setRevealed] = useState(false)
  return (
    <main className="mobile-content profile-screen">
      {groups.map((group) => <section className="profile-group" key={group.title}><h2>{group.title}</h2><div className="profile-fields">{group.ids.map((id) => {
        const field = fields.find((item) => item.id === id)
        if (!field) return null
        if (field.id === 'member-id' && fields.find((item) => item.id === 'has-uan')?.value !== 'Yes') return null
        const value = field.sensitive && !revealed ? field.value.replace(/\S(?=.{4})/g, '•') : field.value
        return <div className="profile-field" key={field.id}><small>{field.label}</small><strong>{value}</strong></div>
      })}</div>{group.title === 'Work' && <button className="profile-history-link" onClick={onViewEmploymentHistory}>View older employment details</button>}</section>)}
      <button className="profile-secondary" onClick={() => setRevealed((value) => !value)}>{revealed ? <EyeOff size={17} /> : <Eye size={17} />}{revealed ? 'Mask sensitive details' : 'Show full ID numbers'}</button>
      <MobileBackup session={session} onRestored={onRestore} />
      <button className="profile-lock-button" onClick={onLock}>Lock vault</button>
    </main>
  )
}
