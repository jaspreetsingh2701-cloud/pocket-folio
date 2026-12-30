import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { ClipboardPaste, ExternalLink, MapPin } from 'lucide-react'
import { mapsUrl, sharedPlace } from './schedule'
import { WalletSheet } from './WalletSheet'

type Props = { value: string; onChange: (place: string) => void }

export function LocationPicker({ value, onChange }: Props) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="text-action" onClick={() => setOpen(true)}>
        <MapPin size={16} />
        {value.trim() ? t('Change location') : t('Choose location')}
      </button>
      {open && <ChooseLocation value={value} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  )
}

function ChooseLocation({ value, onChange, onClose }: Props & { onClose: () => void }) {
  const { t } = useLanguage()
  const [search, setSearch] = useState(value)
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  const place = sharedPlace(selected)
  async function paste() {
    try {
      const link = sharedPlace(await navigator.clipboard.readText(), true)
      if (!link) return setError('Copy a Google Maps link or enter an address below.')
      setSelected(link)
      setError('')
    } catch {
      setError('Paste the link into the field below.')
    }
  }
  return (
    <WalletSheet title={t('Choose location')} onClose={onClose}>
      <div
        className="tw:grid tw:gap-4 tw:grid-cols-1"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
        }}
      >
        <label className="form-label">
          {t('Find a place')}{' '}
          <input
            value={search}
            placeholder={t('Place or address')}
            maxLength={limits.address}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <a
          className="soft-button tw:no-underline"
          target="_blank"
          rel="noopener noreferrer"
          href={search.trim() ? mapsUrl(search) : 'https://www.google.com/maps/'}
        >
          {t('Open Google Maps')} <ExternalLink size={16} />
        </a>
        <p className="muted">
          {t('Pick the exact place in Maps. Tap')} <strong>{t('Share → Copy link')}</strong>
          {t(', then return here.')}
        </p>
        {typeof navigator.clipboard?.readText === 'function' && (
          <button className="soft-button" type="button" onClick={paste}>
            <ClipboardPaste size={16} />
            {t('Paste from Maps')}
          </button>
        )}
        <label className="form-label">
          {t('Selected place')}{' '}
          <input
            placeholder={t('Paste Maps link or type address')}
            value={selected}
            onChange={(e) => {
              setSelected(e.target.value)
              setError('')
            }}
          />
        </label>
        {(error || (selected.trim() && !place)) && (
          <p role="alert">
            {error || 'Use a Google Maps link or an address up to 500 characters.'}
          </p>
        )}
        <button
          type="button"
          className="primary-action"
          disabled={!place}
          onClick={() => {
            onChange(place)
            onClose()
          }}
        >
          {t('Use this location')}
        </button>
      </div>
    </WalletSheet>
  )
}
