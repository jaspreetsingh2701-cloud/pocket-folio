import { ExportDetails } from './ExportDetails'
import { useOfflineStatus } from '../../offlineApp'
import { WalletPicker } from './WalletPicker'
import { useCallback, useEffect, useState } from 'react'
import type { VaultSession, VaultDescriptor } from '../../security/vaultLifecycle'
import { MobileBackup } from './MobileBackup'
import { PageHeader } from './WalletUI'
import { DeviceUnlockSettings } from './DeviceUnlockSettings'
import { version } from '../../../package.json'
import {
  leathers,
  type Leather,
  type WalletPreferences,
  type ThemePreference,
} from './useWalletTheme'
import {
  Users,
  Database,
  FileDown,
  Palette,
  Lock,
  Smartphone,
  Tags,
  HardDrive,
  CalendarClock,
  Check,
  ScanLine,
  Wallet as WalletIcon,
  Download,
  Plus,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trash2,
  KeyRound,
  Timer,
  ChevronRight,
} from 'lucide-react'
import type { WalletField, Wallet } from './mobileData'

interface Props {
  onBack: () => void
  preferences: WalletPreferences
  updatePreferences: (patch: Partial<WalletPreferences>) => void
  expiryCount: number
  onExpiry: () => void
  onScan: () => void
  onProfiles: () => void
  profileName: string
  onBin: () => void
  cards: Wallet[]
  fields: WalletField[]
  categories: string[]
  onCategoriesChange: (categories: string[]) => void
  session: VaultSession
  autoLockMinutes: number
  onAutoLockMinutesChange: (minutes: number) => void
  onRestore: (vault: VaultDescriptor, session: VaultSession) => Promise<void>
  onLock: () => void
  showInstallOption: boolean
  onInstall: () => Promise<void>
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
}

const offlineMessages = {
  native: 'App files are installed on this device.',
  development: 'Development mode requires a connection to your computer.',
  preparing: 'Saving app files. Stay connected until the app is ready.',
  scanner:
    'Wallet ready offline. Keep the cable connected to finish downloading the document scanner.',
  'wallet-only':
    'Wallet ready offline. Reconnect and reopen to finish downloading the document scanner.',
  ready: 'Ready offline. You can disconnect the USB cable.',
  unavailable: 'Offline setup is incomplete. Reconnect and reopen the app to retry.',
  updated: 'Update downloaded. Close and reopen Pocket Folio to use it.',
}
const pages = {
  Personalization: Palette,
  Categories: Tags,
  Security: ShieldCheck,
  Lock,
  Data: Database,
  Storage: HardDrive,
  App: Smartphone,
}
type Page = keyof typeof pages
export function MobileSettings({
  onBack,
  preferences,
  updatePreferences,
  expiryCount,
  onExpiry,
  onScan,
  onBin,
  onProfiles,
  profileName,
  cards,
  fields,
  categories,
  onCategoriesChange,
  session,
  autoLockMinutes,
  onAutoLockMinutesChange,
  onRestore,
  onLock,
  showInstallOption,
  onInstall,
  theme,
  onThemeChange,
}: Props) {
  const offlineStatus = useOfflineStatus()
  const [newCategory, setNewCategory] = useState('')
  const [storageEstimate, setStorageEstimate] = useState<{
    usage: number
    quota: number
    persisted: boolean | null
  } | null>(null)
  const [storageError, setStorageError] = useState('')
  const [storageBusy, setStorageBusy] = useState(false)
  const attachmentBytes = fields.reduce(
    (total, field) => total + (field.attachments ?? []).reduce((sum, file) => sum + file.size, 0),
    0,
  )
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
  }, [refreshStorage])
  const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : bytes < 1024 * 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  const storagePercent = storageEstimate?.quota
    ? Math.min(100, (storageEstimate.usage / storageEstimate.quota) * 100)
    : 0
  const addCategory = () => {
    const name = newCategory.trim().slice(0, 40)
    if (!name || categories.some((item) => item.toLowerCase() === name.toLowerCase())) return
    onCategoriesChange([...categories, name])
    setNewCategory('')
  }
  const renameCategory = (current: string) => {
    const name = window.prompt('Rename category', current)?.trim().slice(0, 40)
    if (!name || name.toLowerCase() === current.toLowerCase()) return
    if (categories.some((item) => item !== current && item.toLowerCase() === name.toLowerCase()))
      return
    onCategoriesChange(categories.map((item) => (item === current ? name : item)))
  }
  const deleteCategory = (category: string) => {
    if (
      category === 'Personal' ||
      !window.confirm(`Delete “${category}”? Cards in this category will move to Personal.`)
    )
      return
    onCategoriesChange(categories.filter((item) => item !== category))
  }

  const [exporting, setExporting] = useState(false)
  const [page, setPage] = useState<Page | null>(null)
  const changePage = (next: Page | null) => {
    setPage(next)
    window.scrollTo(0, 0)
  }
  const menu = (name: Page) => {
    const Icon = pages[name]
    return (
      <button className="data-row tw:w-full" onClick={() => changePage(name)}>
        <Icon size={18} />
        {name}
        <ChevronRight className="tw:ml-auto" size={16} />
      </button>
    )
  }
  function toggle(
    key: 'conceal' | 'reduceMotion' | 'largeText' | 'haptics' | 'lockOnExit' | 'shield',
    label: string,
  ) {
    return (
      <label className="data-row tw:justify-between">
        {label}
        <input
          type="checkbox"
          role="switch"
          checked={preferences[key]}
          onChange={(e) => updatePreferences({ [key]: e.target.checked })}
        />
      </label>
    )
  }
  function frequency(
    key: 'clipboardSeconds' | 'backupDays' | 'expiryDays',
    title: string,
    items: number[],
  ) {
    return (
      <WalletPicker
        variant="row"
        label={title}
        value={preferences[key]}
        onChange={(next) => updatePreferences({ [key]: next })}
        options={items.map((value) => ({
          value,
          label: value ? value + (key === 'clipboardSeconds' ? ' seconds' : ' days') : 'Off',
        }))}
      />
    )
  }
  if (!page)
    return (
      <main className="mobile-content settings-screen settings-menu">
        <PageHeader title="Settings" onBack={onBack} />
        <section>
          <h2>Your vault</h2>
          <div className="wallet-panel">
            <button className="data-row tw:w-full" onClick={onProfiles}>
              <Users size={18} /> Profiles{' '}
              <small className="tw:ml-auto tw:truncate">{profileName}</small>
              <ChevronRight size={16} />
            </button>
            {menu('Personalization')}
            {menu('Categories')}
            <button className="data-row tw:w-full" onClick={onExpiry}>
              <CalendarClock size={18} />
              Document expiry<small className="tw:ml-auto">{expiryCount} alerts</small>
              <ChevronRight size={16} />
            </button>
          </div>
        </section>
        <section>
          <h2>Privacy & access</h2>
          <div className="wallet-panel">
            {menu('Security')}
            {menu('Lock')}
          </div>
        </section>
        <section>
          <h2>On this device</h2>
          <div className="wallet-panel">
            {menu('Data')}
            {menu('Storage')}
            {menu('App')}
          </div>
        </section>
        <button className="primary-action" onClick={onLock}>
          <Lock size={18} />
          Lock vault
        </button>
      </main>
    )
  return (
    <main className="mobile-content settings-screen">
      <PageHeader title={page} onBack={() => changePage(null)} />
      {page === 'Personalization' && (
        <div className="personalization">
          <section>
            <h2>App layout</h2>
            <div className="tw:grid tw:grid-cols-2 tw:gap-3">
              {(['cards', 'compact'] as const).map((layout) => (
                <button
                  className="layout-option"
                  key={layout}
                  aria-pressed={preferences.layout === layout}
                  onClick={() => updatePreferences({ layout })}
                >
                  <span className={'layout-sample sample-' + layout} aria-hidden>
                    {['sky', 'pink', 'yellow', 'mint', 'blue'].map((tone) => (
                      <i data-tone={tone} key={tone} />
                    ))}
                  </span>
                  <span className="tw:inline-flex tw:items-center tw:gap-1">
                    <span className="choice-circle">
                      {preferences.layout === layout && <Check size={13} />}
                    </span>
                    {layout === 'cards' ? 'Cards' : 'Compact list'}
                  </span>
                </button>
              ))}
            </div>
            <p>Applies everywhere you see your cards, including Home, Search and Details.</p>
          </section>
          <section>
            <h2>Appearance</h2>
            <div
              className="theme-switch tw:grid tw:grid-cols-3"
              role="group"
              aria-label="Appearance"
            >
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <button
                  key={mode}
                  aria-pressed={theme === mode}
                  onClick={() => onThemeChange(mode)}
                >
                  {mode}
                </button>
              ))}
            </div>
          </section>

          {preferences.layout === 'cards' && (
            <section>
              <div className="tw:flex tw:justify-between">
                <h2>Leather color</h2>
                <small>{preferences.leather}</small>
              </div>
              <div className="tw:flex tw:justify-between tw:px-1">
                {(Object.keys(leathers) as Leather[]).map((leather) => {
                  const [light, deep] = leathers[leather]
                  return (
                    <button
                      className="leather-swatch"
                      key={leather}
                      title={leather}
                      aria-label={leather}
                      aria-pressed={preferences.leather === leather}
                      style={{ background: `linear-gradient(140deg,${light},${deep})` }}
                      onClick={() => updatePreferences({ leather })}
                    >
                      {leather === preferences.leather && <Check size={18} />}
                    </button>
                  )
                })}
              </div>
            </section>
          )}
          <button className="primary-action" onClick={onBack}>
            View Home
          </button>
          <section className="tw:mt-5">
            <h2>Comfort</h2>
            <div className="wallet-panel">
              {'vibrate' in navigator && toggle('haptics', 'Gentle haptics')}
              {toggle('reduceMotion', 'Reduce motion')}
              {toggle('largeText', 'Larger text')}
            </div>
          </section>
        </div>
      )}
      {page === 'Security' && (
        <>
          <div className="wallet-panel">
            <DeviceUnlockSettings session={session} />
            <details>
              <summary className="data-row">
                <KeyRound size={21} /> Change password
                <ChevronRight className="tw:ml-auto" size={18} />
              </summary>
              <p>
                Have your recovery key ready. Lock the vault, then choose “Forgot your password?” to
                set a new password with that key.
              </p>
            </details>
          </div>
          <h2 className="tw:mt-5">Privacy</h2>
          <div className="wallet-panel">
            {toggle('conceal', 'Hide again after 15 seconds')}
            {toggle('shield', 'Hide when backgrounded')}
            {typeof navigator.clipboard?.readText === 'function' &&
              frequency('clipboardSeconds', 'Clear clipboard', [0, 30, 60, 120])}
          </div>
          <p>
            Clipboard clearing needs permission and an active app. App switcher previews depend on
            your device.
          </p>
        </>
      )}
      {page === 'Lock' && (
        <>
          <div className="wallet-panel">
            <WalletPicker
              variant="row"
              label="Auto-lock"
              icon={<Timer size={21} />}
              value={autoLockMinutes}
              onChange={onAutoLockMinutesChange}
              options={[5, 10, 15, 30, 0].map((value) => ({
                value,
                label: value ? value + ' min' : 'Never',
              }))}
            />
            {!autoLockMinutes && (
              <small>Auto-lock is off. Lock your vault before leaving this device.</small>
            )}
            {toggle('lockOnExit', 'Lock when backgrounded')}
          </div>
          <button className="primary-action tw:mt-5" onClick={onLock}>
            Lock vault
          </button>
        </>
      )}
      {page === 'Data' && (
        <>
          <div className="wallet-panel action-list tw:mb-4">
            <button onClick={() => setExporting(true)}>
              <FileDown size={17} />
              Export details as PDF
            </button>
            <button onClick={onBin}>
              <Trash2 size={17} />
              Recycle bin
            </button>
            <button onClick={onScan}>
              <ScanLine size={17} />
              Scan a document
            </button>
            {frequency('expiryDays', 'Expiry reminders', [0, 7, 15, 30, 60])}
            {frequency('backupDays', 'Backup reminders', [0, 7, 30, 90])}
          </div>
          <MobileBackup
            cards={cards}
            key={session.vaultId}
            session={session}
            onRestored={onRestore}
          />
        </>
      )}
      {page === 'Storage' && (
        <div className="settings-extra">
          <section className="profile-group storage-settings">
            <div className="storage-settings-heading">
              <Database size={18} />
              <h2>Device storage</h2>
              <button
                type="button"
                onClick={() => void handleRefreshStorage()}
                disabled={storageBusy}
                aria-label="Refresh storage usage"
              >
                <RefreshCw size={14} />
              </button>
            </div>
            {storageEstimate ? (
              <>
                <div className="storage-usage-values">
                  <strong>{formatBytes(storageEstimate.usage)} used</strong>
                  <span>
                    {storageEstimate.quota
                      ? `${formatBytes(Math.max(0, storageEstimate.quota - storageEstimate.usage))} available`
                      : 'Available space unknown'}
                  </span>
                </div>
                {storageEstimate.quota > 0 && (
                  <small>Estimated browser quota: {formatBytes(storageEstimate.quota)}</small>
                )}
                <div
                  className="storage-meter-track"
                  role="progressbar"
                  aria-label="Browser storage used"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(storagePercent)}
                >
                  <span style={{ width: `${storagePercent}%` }} />
                </div>
                <small>
                  {storagePercent.toFixed(1)}% of estimated browser storage used. This includes
                  Pocket Folio, its offline cache and other data stored for this website.
                </small>
                <div className="storage-usage-breakdown">
                  <span>Attachments in this profile</span>
                  <strong>{formatBytes(attachmentBytes)}</strong>
                </div>
                <div className="storage-persistence-status">
                  <ShieldCheck size={14} />
                  {storageEstimate.persisted
                    ? 'Persistent storage is enabled'
                    : 'Browser may evict site data under storage pressure'}
                </div>
                {!storageEstimate.persisted && (
                  <button
                    className="profile-secondary"
                    type="button"
                    onClick={() => void requestPersistentStorage()}
                    disabled={storageBusy}
                  >
                    Request persistent storage
                  </button>
                )}
              </>
            ) : (
              <p>Storage usage will appear when the browser supports storage estimates.</p>
            )}
            {storageError && (
              <small className="storage-error" role="alert">
                {storageError}
              </small>
            )}
          </section>
        </div>
      )}
      {page === 'Categories' && (
        <div className="settings-extra">
          <section className="profile-group mobile-category-settings">
            <h2>Categories</h2>
            <p>Organise your cards. Deleting a category moves its cards to Personal.</p>
            <div className="mobile-category-add">
              <input
                aria-label="New category name"
                value={newCategory}
                maxLength={40}
                onChange={(event) => setNewCategory(event.target.value)}
                placeholder="New category"
              />
              <button type="button" onClick={addCategory} disabled={!newCategory.trim()}>
                <Plus size={15} /> Add
              </button>
            </div>
            <ul>
              {categories.map((category) => (
                <li key={category}>
                  <span>{category}</span>
                  <button
                    type="button"
                    onClick={() => renameCategory(category)}
                    aria-label={`Rename ${category}`}
                  >
                    <Pencil size={14} />
                  </button>
                  {category !== 'Personal' && (
                    <button
                      type="button"
                      onClick={() => deleteCategory(category)}
                      aria-label={`Delete ${category}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      {page === 'App' && (
        <div className="settings-extra">
          <div className="tw:text-center tw:mb-5">
            <WalletIcon size={36} />
            <h2>Pocket Folio</h2>
            <p>Version {version} · On this device</p>
            <div className="wallet-panel tw:mb-4">
              <p role="status" className="tw:pt-3">
                {offlineMessages[offlineStatus]}
              </p>
            </div>
          </div>
          {showInstallOption && (
            <section className="profile-group app-install-settings">
              <h2>Install app</h2>
              <p>Add Pocket Folio to your device for a convenient app-like experience.</p>
              <button
                className="profile-secondary"
                type="button"
                onClick={() => {
                  void onInstall()
                }}
              >
                <Download size={17} />
                Install Pocket Folio
              </button>
              <small>
                If the install prompt is not available, open your browser menu and choose Install
                app or Add to Home screen.
              </small>
            </section>
          )}
        </div>
      )}
      {exporting && (
        <ExportDetails cards={cards} title="Selected details" onClose={() => setExporting(false)} />
      )}
    </main>
  )
}
