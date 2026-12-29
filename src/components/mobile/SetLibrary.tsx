import { ArrowDown, ArrowUp, Ellipsis, Pencil, Plus, Pin, PinOff, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FormTemplate, Wallet, WalletField } from './mobileData'
import { homeSets, moveSet, setLimit, suggestedSets, toggleSetPin } from './walletSets'
import { makeId } from './walletRecords'
import { PageHeader, IconButton } from './WalletUI'
import { WalletSheet } from './WalletSheet'

interface Props {
  cards: Wallet[]
  fields: WalletField[]
  forms: FormTemplate[]
  onOpen: (set: FormTemplate) => void
  onChange: (sets: FormTemplate[]) => void
  onEdit: (set?: FormTemplate) => void
  onDelete: (set: FormTemplate) => void
  onClose: () => void
}

export function SetLibrary({
  cards,
  fields,
  forms,
  onOpen,
  onChange,
  onEdit,
  onDelete,
  onClose,
}: Props) {
  const [managing, setManaging] = useState<FormTemplate>()
  const pinned = homeSets(forms)
  const others = forms.filter((item) => !item.pinned)
  const recent = forms
    .filter((item) => item.lastUsed)
    .sort((a, b) => b.lastUsed! - a.lastUsed!)
    .slice(0, 3)
  const suggestions = suggestedSets(cards, forms)
  const group = managing?.pinned ? pinned : others
  const full = pinned.length >= setLimit
  const readyIds = new Set(
    fields.filter((f) => f.value.trim() || f.attachments?.length).map((f) => f.id),
  )
  function list(items: FormTemplate[]) {
    return (
      <div className="wallet-panel">
        {items.map((item) => {
          const count =
            item.fieldIds.filter((id) => readyIds.has(id)).length + item.customFields.length
          return (
            <div className="data-row" key={item.id}>
              <button className="tw:flex-1 tw:min-w-0 tw:text-left" onClick={() => onOpen(item)}>
                <strong>{item.name}</strong>
                <small className="tw:block">
                  {count} of {item.fieldIds.length + item.customFields.length} ready
                </small>
              </button>
              <IconButton label={'Manage ' + item.name} onClick={() => setManaging(item)}>
                <Ellipsis size={18} />
              </IconButton>
            </div>
          )
        })}
      </div>
    )
  }
  return (
    <main className="mobile-content set-library">
      <PageHeader
        title="My sets"
        onBack={onClose}
        action={
          <button className="text-action" onClick={() => onEdit()}>
            <Plus size={17} />
            Create a set
          </button>
        }
      />
      <p className="muted">
        Bring details from different cards together. Pin up to four sets to Grab a set.
      </p>
      {!!recent.length && (
        <>
          <div className="section-heading">
            <h2>Recently used</h2>
          </div>
          <div className="tw:flex tw:gap-2 tw:flex-wrap">
            {recent.map((item) => (
              <button
                className="soft-button tw:max-w-full"
                key={item.id}
                onClick={() => onOpen(item)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </>
      )}
      <section>
        <div className="section-heading">
          <h2>On Home</h2>
          <small>
            {pinned.length} of {setLimit}
          </small>
        </div>
        {pinned.length ? (
          list(pinned)
        ) : (
          <p className="muted">Use the menu beside a set to pin it here.</p>
        )}
      </section>
      {!!others.length && (
        <section>
          <div className="section-heading">
            <h2>Other sets</h2>
          </div>
          {list(others)}
        </section>
      )}
      {!!suggestions.length && (
        <section>
          <div className="section-heading">
            <h2>Based on your cards</h2>
          </div>
          <div className="wallet-panel action-list">
            {suggestions.map((item) => (
              <button
                key={item.name}
                onClick={() => onEdit({ ...item, id: makeId(), pinned: !full })}
              >
                <span className="tw:flex-1 tw:text-left">
                  <strong>{item.name}</strong>
                  <small className="tw:block">{item.fieldIds.length} details</small>
                </span>
                <Plus size={18} />
              </button>
            ))}
          </div>
        </section>
      )}
      {managing && (
        <WalletSheet title={managing.name} onClose={() => setManaging(undefined)}>
          {!managing.pinned && full && <p className="muted">Unpin one set to make room on Home.</p>}
          <div className="wallet-panel action-list">
            <button
              disabled={!managing.pinned && full}
              onClick={() => {
                onChange(toggleSetPin(forms, managing))
                setManaging(undefined)
              }}
            >
              {managing.pinned ? <PinOff size={17} /> : <Pin size={17} />}
              {managing.pinned ? 'Unpin from Home' : 'Pin to Home'}
            </button>
            <button onClick={() => onEdit(managing)}>
              <Pencil size={17} />
              Rename or edit
            </button>
            {([-1, 1] as const).map((step) => (
              <button
                key={step}
                disabled={!group[group.indexOf(managing) + step]}
                onClick={() => {
                  onChange(moveSet(forms, managing, step))
                  setManaging(undefined)
                }}
              >
                {step === -1 ? <ArrowUp size={17} /> : <ArrowDown size={17} />}
                {step === -1 ? 'Move up' : 'Move down'}
              </button>
            ))}
            <button
              className="danger"
              onClick={() => {
                onDelete(managing)
                setManaging(undefined)
              }}
            >
              <Trash2 size={17} />
              Delete set
            </button>
          </div>
        </WalletSheet>
      )}
    </main>
  )
}
