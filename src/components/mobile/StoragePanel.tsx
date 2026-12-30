import { useLanguage } from '../i18n/language'
import { useConfirmation } from './useConfirmation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { HardDrive, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { IconButton } from './WalletUI'
import type { MobileAppData } from './mobileDatabase'
import type { Wallet, WalletAttachment } from './mobileData'
import { readShare, defaultShare, storageBounds, saveShare } from './storagePolicy'

export interface StorageProps {
  data: MobileAppData
  onRemove: (file: WalletAttachment) => void
}
function filesOnCard(
  wallet: Wallet,
  profile: string,
): { file: WalletAttachment; profile: string; card: string }[] {
  const files = wallet.fields.flatMap((field) => field.attachments ?? [])
  return [
    ...files.map((file) => ({ file, card: wallet.title, profile })),
    ...(wallet.subcards ?? []).flatMap((child) => filesOnCard(child, profile)),
  ]
}
export function StoragePanel({ data, onRemove }: StorageProps) {
  const { t } = useLanguage()
  const ask = useConfirmation()
  const [storageEstimate, setStorageEstimate] = useState<{
    usage: number
    quota: number
    persisted: boolean | null
  } | null>(null)
  const [storageError, setStorageError] = useState('')
  const [storageBusy, setStorageBusy] = useState(false)
  const [share, setShare] = useState(readShare)
  const files = useMemo(
    () =>
      data.wallets
        .flatMap((card) =>
          filesOnCard(
            card,
            data.directory?.profiles.find((p) => p.id === card.profileId)?.name ?? data.profileName,
          ),
        )
        .sort((a, b) => b.file.size - a.file.size),
    [data],
  )
  const attachmentBytes = files.reduce((n, item) => n + item.file.size, 0)
  const refreshStorage = useCallback(async () => {
    try {
      if (!navigator.storage?.estimate) {
        await Promise.resolve()
        setStorageError('Storage estimates are unavailable in this browser.')
        return
      }
      const estimate = await navigator.storage.estimate()
      const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : null
      setStorageEstimate({ usage: estimate.usage ?? 0, quota: estimate.quota ?? 0, persisted })
      setStorageError('')
    } catch (error) {
      setStorageError(
        error instanceof Error ? error.message : 'Could not read browser storage usage.',
      )
    }
  }, [])
  const handleRefreshStorage = async () => {
    setStorageBusy(true)
    await refreshStorage()
    setStorageBusy(false)
  }
  const requestPersistentStorage = async () => {
    if (!navigator.storage?.persist) {
      setStorageError('This browser does not support persistent storage requests.')
      return
    }
    setStorageBusy(true)
    try {
      await navigator.storage.persist()
      await refreshStorage()
    } catch {
      setStorageError('Could not request persistent storage.')
    } finally {
      setStorageBusy(false)
    }
  }
  useEffect(() => {
    void Promise.resolve().then(() => refreshStorage())
  }, [refreshStorage, data])
  const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : bytes < 1024 * 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`

  const { usage = 0, quota = 0 } = storageEstimate ?? {}
  const { minimum, maximum, limit } = storageBounds(usage, quota, share)
  const storagePercent = quota ? Math.min(100, (100 * usage) / limit) : 0
  function applyShare(value: number) {
    try {
      saveShare(value)
      setShare(value)
      setStorageError('')
    } catch {
      setStorageError('Unable to save this limit. Check your browser storage settings.')
    }
  }
  return (
    <div className="settings-extra">
      <section className="profile-group storage-settings">
        <div className="storage-settings-heading">
          <HardDrive size={18} />
          <h2>{t('Device storage')}</h2>
          <button
            type="button"
            onClick={() => void handleRefreshStorage()}
            disabled={storageBusy}
            aria-label={t('Refresh storage usage')}
          >
            <RefreshCw size={14} />
          </button>
        </div>
        {storageEstimate ? (
          <>
            <div className="storage-usage-values">
              <strong>
                {formatBytes(usage)} {t('used')}
              </strong>
              <span>
                {quota ? formatBytes(Math.max(0, limit - usage)) + ' left' : t('Limit unavailable')}
              </span>
            </div>
            <div
              className="storage-meter-track"
              role="progressbar"
              aria-label={t('App storage used')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(storagePercent)}
            >
              <span style={{ width: `${storagePercent}%` }} />
            </div>
            {quota > 0 && (
              <>
                {storagePercent >= 80 && (
                  <p role="status" className={storagePercent >= 95 ? 'storage-error' : 'muted'}>
                    {storagePercent >= 95 ? t('Storage almost full.') : t('Storage is filling up.')}{' '}
                    {t('Review large files or raise the limit.')}
                  </p>
                )}
                <label className="tw:block tw:my-3">
                  {t('App limit ·')} {formatBytes(limit)} ({((100 * limit) / quota).toFixed(1)}%)
                  <input
                    className="quota-slider"
                    type="range"
                    min={minimum}
                    max={Math.max(minimum, maximum)}
                    disabled={minimum >= maximum}
                    value={limit}
                    step="1"
                    aria-label={t('App storage limit')}
                    aria-valuetext={formatBytes(limit)}
                    onKeyDown={(e) => {
                      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
                        return
                      e.preventDefault()
                      const change = ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1
                      applyShare(
                        Math.max(
                          minimum,
                          Math.min(maximum, limit + change * Math.ceil(quota / 100)),
                        ) / quota,
                      )
                    }}
                    onChange={(e) => applyShare(e.target.valueAsNumber / quota)}
                  />
                  <span className="tw:flex tw:justify-between">
                    <small>
                      {t('Used ·')} {formatBytes(usage)}
                    </small>
                    <small>50% · {formatBytes(maximum)}</small>
                  </span>
                </label>
                <small>
                  {t('Browser quota ·')} {formatBytes(quota)}
                  {t(
                    '. Usage includes all profiles and offline app files. This limit applies to new vault data.',
                  )}{' '}
                </small>
                {minimum > maximum ? (
                  <p>{t('Usage exceeds 50%. Remove files before increasing storage.')}</p>
                ) : (
                  <button className="text-action" onClick={() => applyShare(defaultShare)}>
                    {t('Use default (⅓ of quota)')}
                  </button>
                )}
              </>
            )}
            <div className="storage-usage-breakdown">
              <span>{t('Files in all profiles')}</span>
              <strong>{formatBytes(attachmentBytes)}</strong>
            </div>
            <div className="storage-persistence-status">
              <ShieldCheck size={14} />
              {storageEstimate.persisted
                ? t('Persistent storage is enabled')
                : t('Browser may evict site data under storage pressure')}
            </div>
            {!storageEstimate.persisted && (
              <button
                className="profile-secondary"
                type="button"
                onClick={() => void requestPersistentStorage()}
                disabled={storageBusy}
              >
                {t('Request persistent storage')}
              </button>
            )}
          </>
        ) : (
          <p>{t('Storage usage will appear when the browser supports storage estimates.')}</p>
        )}
        {storageError && (
          <small className="storage-error" role="alert">
            {storageError}
          </small>
        )}
      </section>
      <section className="profile-group">
        <h2>{t('Largest files')}</h2>
        {files.length ? (
          <>
            <p className="muted">
              {t('Review before removing. Deleting a file keeps the detail and its card.')}
            </p>
            {files.map(({ file, card, profile }) => (
              <div className="data-row" key={file.id}>
                <div className="tw:flex-1 tw:min-w-0">
                  <strong className="tw:block tw:truncate">{file.name}</strong>
                  <small>
                    {profile} · {card} · {formatBytes(file.size)}
                  </small>
                </div>
                <IconButton
                  label={'Delete ' + file.name}
                  onClick={async () => {
                    if (
                      await ask({
                        title: 'Delete attachment?',
                        message: `“${file.name}” will be permanently removed from ${profile} · ${card}.`,
                        action: 'Delete',
                        destructive: true,
                      })
                    )
                      onRemove(file)
                  }}
                >
                  <Trash2 size={17} />
                </IconButton>
              </div>
            ))}
          </>
        ) : (
          <p className="muted">
            {t(
              'No attachments. Empty the recycle bin in Data or free up space on this device.',
            )}{' '}
          </p>
        )}
      </section>
    </div>
  )
}
