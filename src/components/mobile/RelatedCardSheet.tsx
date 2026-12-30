import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { Copy, Plus } from 'lucide-react'
import type { Wallet } from './mobileData'
import type { RelatedCardMode } from './walletRecords'
import { WalletSheet } from './WalletSheet'

interface Props {
  parent: Wallet
  employer: boolean
  onAdd: (name: string, mode: RelatedCardMode) => void
  onClose: () => void
}

export function RelatedCardSheet({ parent, employer, onAdd, onClose }: Props) {
  const { t } = useLanguage()
  const canCopy = parent.fields.length > 0
  const [mode, setMode] = useState<RelatedCardMode>(canCopy ? 'template' : 'blank')
  const [name, setName] = useState('')
  const title = employer ? 'Add employer' : 'Add related card'
  return (
    <WalletSheet title={title} onClose={onClose}>
      <form
        className="tw:grid tw:gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim()) return
          onAdd(name.trim(), employer ? 'employer' : mode)
          onClose()
        }}
      >
        <label className="form-label">
          {employer ? t('Company name') : t('Related card name')}
          <input
            required
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        {!employer && canCopy && (
          <fieldset className="wallet-panel related-choices">
            <legend className="tw:sr-only">{t('Start with')}</legend>
            <label className="data-row">
              <Copy size={18} />
              <span>
                <strong>{t('Copy template')}</strong>
                <small>
                  {t('Reuse the fields from')} {parent.title}
                  {t('. Answers and files won’t be copied.')}
                </small>
              </span>
              <input
                type="radio"
                name="mode"
                checked={mode === 'template'}
                onChange={() => setMode('template')}
              />
            </label>
            <label className="data-row">
              <Plus size={18} />
              <span>
                <strong>{t('Start from scratch')}</strong>
                <small>{t('Add your own details to an empty card.')}</small>
              </span>
              <input
                type="radio"
                name="mode"
                checked={mode === 'blank'}
                onChange={() => setMode('blank')}
              />
            </label>
          </fieldset>
        )}
        <button className="primary-action" disabled={!name.trim()}>
          {title}
        </button>
      </form>
    </WalletSheet>
  )
}
