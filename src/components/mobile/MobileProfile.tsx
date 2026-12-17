import { useState } from 'react'
import type { VaultSession, VaultDescriptor } from '../../security/vaultLifecycle'
import { MobileBackup } from './MobileBackup'
import { Eye, EyeOff, Plus, Pencil, Trash2 } from 'lucide-react'
import type { WalletField } from './mobileData'

interface Props { fields: WalletField[]; categories: string[]; onCategoriesChange: (categories: string[]) => void; session: VaultSession; autoLockMinutes: number; onAutoLockMinutesChange: (minutes: number) => void; onRestore: (vault: VaultDescriptor, session: VaultSession) => Promise<void>; onViewEmploymentHistory: () => void; onLock: () => void }

const groups = [
  { title: 'ID', ids: ['full-name', 'email', 'mobile', 'pan', 'aadhaar', 'driving-license', 'voter-id', 'address'] },
  { title: 'Work', ids: ['company', 'current-employer', 'joining-date', 'exit-date', 'work-location', 'work-address', 'has-uan', 'member-id', 'designation-on-exit', 'last-drawn-salary'] },
  { title: 'Pay', ids: ['ctc', 'fixed', 'variable'] },
  { title: 'EPF', ids: ['uan'] },
]

export function MobileProfile({ fields, categories, onCategoriesChange, session, autoLockMinutes, onAutoLockMinutesChange, onRestore, onViewEmploymentHistory, onLock }: Props) {
  const [revealed, setRevealed] = useState(false)
  const [newCategory, setNewCategory] = useState('')
  const addCategory = () => {
    const name = newCategory.trim().slice(0, 40)
    if (!name || categories.some((item) => item.toLowerCase() === name.toLowerCase())) return
    onCategoriesChange([...categories, name])
    setNewCategory('')
  }
  const renameCategory = (current: string) => {
    const name = window.prompt('Rename category', current)?.trim().slice(0, 40)
    if (!name || name.toLowerCase() === current.toLowerCase()) return
    if (categories.some((item) => item !== current && item.toLowerCase() === name.toLowerCase())) return
    onCategoriesChange(categories.map((item) => item === current ? name : item))
  }
  const deleteCategory = (category: string) => {
    if (category === 'Personal' || !window.confirm(\`Delete “\${category}”? Cards in this category will move to Personal.\`)) return
    onCategoriesChange(categories.filter((item) => item !== category))
  }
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
      <section className="profile-group auto-lock-settings"><h2>Security</h2><label htmlFor="auto-lock-minutes">Lock vault after inactivity</label><select id="auto-lock-minutes" value={autoLockMinutes} onChange={(event) => onAutoLockMinutesChange(Number(event.target.value))}><option value={5}>5 minutes</option><option value={10}>10 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option></select><small>Your vault stays open when you briefly switch apps, then locks after this period without activity.</small></section>
      <section className="profile-group mobile-category-settings">
        <h2>Categories</h2>
        <p>Organise your cards. Deleting a category moves its cards to Personal.</p>
        <div className="mobile-category-add"><input aria-label="New category name" value={newCategory} maxLength={40} onChange={(event) => setNewCategory(event.target.value)} placeholder="New category" /><button type="button" onClick={addCategory} disabled={!newCategory.trim()}><Plus size={15} /> Add</button></div>
        <ul>{categories.map((category) => <li key={category}><span>{category}</span><button type="button" onClick={() => renameCategory(category)} aria-label={`Rename ${category}`}><Pencil size={14} /></button>{category !== 'Personal' && <button type="button" onClick={() => deleteCategory(category)} aria-label={`Delete ${category}`}><Trash2 size={14} /></button>}</li>)}</ul>
      </section>
      <MobileBackup session={session} onRestored={onRestore} />
      <button className="profile-lock-button" onClick={onLock}>Lock vault</button>
    </main>
  )
}
