import { Check, Plus, UserRound } from 'lucide-react'
import type { Pocket } from './vaultProfiles'

interface Props {
  active: Pocket
  others: Pocket[]
  onSelect: (pocket: Pocket) => void
  onAdd: () => void
}
export function Profiles({ active, others, onSelect, onAdd }: Props) {
  return (
    <>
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
      <button className="primary-action add-profile tw:mt-6" onClick={onAdd}>
        <Plus size={18} />
        Add profile
      </button>
    </>
  )
}
