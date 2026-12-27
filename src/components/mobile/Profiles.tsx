import { Check, Plus, UserRound } from 'lucide-react'
import type { Pocket } from './vaultProfiles'
import { PageHeader } from './WalletUI'

interface Props {
  active: Pocket
  others: Pocket[]
  onSelect: (pocket: Pocket) => void
  onAdd: () => void
  onBack: () => void
}
export function Profiles({ active, others, onSelect, onAdd, onBack }: Props) {
  return (
    <main className="mobile-content">
      <PageHeader title="Profiles" onBack={onBack} />
      <p className="muted tw:mb-5">
        Each profile has its own cards and sets. One password unlocks every profile. Encrypted
        backups include them all.
      </p>
      <div className="wallet-panel action-list">
        {[active, ...others].map((item) => (
          <button key={item.id} aria-pressed={item.id === active.id} onClick={() => onSelect(item)}>
            <UserRound size={18} />
            <strong className="tw:flex-1 tw:text-left">{item.profileName}</strong>
            {item.id === active.id && <Check size={18} />}
          </button>
        ))}
      </div>
      <button className="primary-action tw:mt-6" onClick={onAdd}>
        <Plus size={18} />
        Add profile
      </button>
    </main>
  )
}
