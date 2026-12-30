import { useLanguage } from '../i18n/language'
import { useEffect, useState } from 'react'
import { Copy, RefreshCw } from 'lucide-react'
import { checkWebUpdate, readAppInfo } from './appInfo'

export function AppInformation() {
  const { t } = useLanguage()
  const [info, setInfo] = useState<Awaited<ReturnType<typeof readAppInfo>>>()
  const [message, setMessage] = useState('')
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    void readAppInfo().then(setInfo)
  }, [])

  if (!info) return <p>{t('Reading app information…')}</p>
  const rows = Object.entries(info.rows)

  async function copyInfo() {
    const lines = rows.map(([label, value]) => `${label}: ${value}`)
    try {
      await navigator.clipboard.writeText(['Pocket Vault', ...lines].join('\n'))
      setMessage('App information copied.')
    } catch {
      setMessage('Clipboard unavailable. Select the app information above to copy it.')
    }
  }

  async function check() {
    setChecking(true)
    setMessage('')
    try {
      setMessage(await checkWebUpdate())
    } catch {
      setMessage('Could not check for updates. Check your connection and try again.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <section aria-label={t('App information')} className="profile-group tw:my-4 tw:grid tw:gap-3">
      <dl className="tw:grid tw:gap-2 tw:text-left tw:select-text">
        {rows.map(([label, value]) => (
          <div key={label} className="tw:flex tw:justify-between tw:gap-3">
            <dt className="tw:text-(--secondary)">{label}</dt>
            <dd className="tw:text-right tw:font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {info.playStore && (
        <a
          className="profile-secondary"
          href="https://play.google.com/store/apps/details?id=com.pocketfolio.app"
        >
          {t('Check for updates on Google Play')}
        </a>
      )}
      {info.native && !info.playStore && (
        <span>
          {t(
            'For updates, check where you installed Pocket Vault. Install over this copy to keep your vault.',
          )}{' '}
        </span>
      )}
      {!info.native && !import.meta.env.DEV && (
        <button className="profile-secondary" type="button" onClick={check} disabled={checking}>
          <RefreshCw size={17} />
          {checking ? t('Checking…') : t('Check for updates')}
        </button>
      )}
      <button className="profile-secondary" type="button" onClick={copyInfo} disabled={checking}>
        <Copy size={17} /> {t('Copy app information')}
      </button>
      <div role="status" hidden={!message}>
        {message}
      </div>
    </section>
  )
}
