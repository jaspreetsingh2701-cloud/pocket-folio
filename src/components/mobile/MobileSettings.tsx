import { useLanguage } from '../i18n/language'
import { LanguageButton } from '../i18n/LanguageButton'
import { clipboardIntervals } from './sensitiveClipboard'
import { Plans } from './Plans'
import { Profiles } from './Profiles'
import { DocumentExpiry } from './DocumentExpiry'
import { useConfirmation } from './useConfirmation'
import { lockIntervals } from './sessionTimeout'
import { WalletSheet } from './WalletSheet'
import { StoragePanel, type StorageProps } from './StoragePanel'
import { WalletLogo } from '../WalletLogo'
import { SupportLinks } from '../../support/SupportLinks'
import { ResetApp } from './ResetApp'
import { ExportDetails } from './ExportDetails'
import { useOfflineStatus } from '../../offlineApp'
import { WalletPicker } from './WalletPicker'
import { useState, type ComponentProps } from 'react'
import type { VaultSession, VaultDescriptor } from '../../security/vaultLifecycle'
import { MobileBackup } from './MobileBackup'
import { PageHeader } from './WalletUI'
import { DeviceUnlockSettings } from './DeviceUnlockSettings'
import { AppInformation } from './AppInformation'
import {
  leathers,
  type Leather,
  type WalletPreferences,
  type ThemePreference,
} from './useWalletTheme'
import {
  Users,
  Cloud,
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
  Download,
  Plus,
  Pencil,
  ShieldCheck,
  Trash2,
  KeyRound,
  Timer,
  ChevronRight,
} from 'lucide-react'
import type { Wallet } from './mobileData'

interface Props {
  workspace: boolean
  selected: SettingsPage | null
  onSelect: (page: SettingsPage | null) => void
  recovery: boolean
  onBack: () => void
  preferences: WalletPreferences
  updatePreferences: (patch: Partial<WalletPreferences>) => void
  expiryCount: number
  onScan: () => void
  profiles: ComponentProps<typeof Profiles>
  onOpenDocument: ComponentProps<typeof DocumentExpiry>['onOpen']
  onBin: () => void
  cards: Wallet[]
  storage: StorageProps
  onErase: (password: string) => Promise<void>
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
  updated: 'Update downloaded. Close and reopen Pocket Vault to use it.',
}
const pages = {
  Profiles: Users,
  'Document expiry': CalendarClock,
  'Plans & upgrade': Cloud,
  Personalization: Palette,
  Categories: Tags,
  Security: ShieldCheck,
  Lock,
  Data: Database,
  Storage: HardDrive,
  App: Smartphone,
}
export type SettingsPage = keyof typeof pages
export function MobileSettings({
  workspace,
  selected,
  onSelect,
  recovery,
  onBack,
  preferences,
  updatePreferences,
  expiryCount,
  onScan,
  onBin,
  profiles,
  onOpenDocument,
  cards,
  storage,
  onErase,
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
  const { t } = useLanguage()
  const ask = useConfirmation()
  const [renaming, setRenaming] = useState<string>()
  const [draftName, setDraftName] = useState('')
  const taken = categories.some(
    (name) => name !== renaming && name.toLowerCase() === draftName.trim().toLowerCase(),
  )
  const offlineStatus = useOfflineStatus()
  const [newCategory, setNewCategory] = useState('')
  const addCategory = () => {
    const name = newCategory.trim().slice(0, 40)
    if (!name || categories.some((item) => item.toLowerCase() === name.toLowerCase())) return
    onCategoriesChange([...categories, name])
    setNewCategory('')
  }
  const deleteCategory = async (category: string) => {
    if (
      category === 'Personal' ||
      !(await ask({
        title: `Delete “${category}”?`,
        message: 'Cards in this category will move to Personal.',
        action: 'Delete category',
        destructive: true,
      }))
    )
      return
    onCategoriesChange(categories.filter((item) => item !== category))
  }

  const [exporting, setExporting] = useState(false)
  const page = selected ?? (workspace ? 'Personalization' : null)
  const changePage = (next: SettingsPage | null) => {
    onSelect(next)
    window.scrollTo(0, 0)
  }
  const menu = (name: SettingsPage, caption?: string) => {
    const Icon = pages[name]
    return (
      <button
        className="data-row tw:w-full"
        aria-current={page === name ? 'page' : undefined}
        onClick={() => changePage(name)}
      >
        <Icon size={18} />
        {t(name)}
        {caption && <small className="tw:ml-auto tw:truncate">{caption}</small>}
        <ChevronRight className={caption && !workspace ? undefined : 'tw:ml-auto'} size={16} />
      </button>
    )
  }
  function toggle(
    key:
      'conceal' | 'reduceMotion' | 'largeText' | 'haptics' | 'lockOnExit' | 'shield' | 'tapToEdit',
    label: string,
  ) {
    return (
      <label className="data-row tw:justify-between">
        {t(label)}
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
        label={t(title)}
        value={preferences[key]}
        onChange={(next) => updatePreferences({ [key]: next })}
        options={items.map((value) => ({
          value,
          label: value
            ? value + (key === 'clipboardSeconds' ? t(' seconds', ' सेकंड') : t(' days', ' दिन'))
            : t('Off'),
        }))}
      />
    )
  }
  const navigation = (
    <>
      <section>
        <h2>{t('Your vault')}</h2>
        <div className="wallet-panel">
          {menu('Profiles', profiles.active.profileName)}
          {menu('Personalization')}
          {menu('Categories')}
          {menu('Plans & upgrade')}
          {menu('Document expiry', expiryCount + ' ' + t('alerts'))}
        </div>
      </section>
      <section>
        <h2>{t('Privacy & access')}</h2>
        <div className="wallet-panel">
          {menu('Security')}
          {menu('Lock')}
        </div>
      </section>
      <section>
        <h2>{t('On this device')}</h2>
        <div className="wallet-panel">
          {menu('Data')}
          {menu('Storage')}
          {menu('App')}
          <SupportLinks />
        </div>
      </section>
      {!workspace && (
        <button className="primary-action" onClick={onLock}>
          <Lock size={18} />
          {t('Lock vault')}
        </button>
      )}
    </>
  )
  if (!page)
    return (
      <main className="mobile-content settings-screen settings-menu">
        <PageHeader title={t('Settings')} onBack={onBack} />
        {navigation}
      </main>
    )
  const action = page === 'Document expiry' && (
    <button className="text-action" onClick={onScan}>
      <ScanLine size={17} /> {t('Scan')}
    </button>
  )
  const details = (
    <>
      {page === 'Profiles' && <Profiles {...profiles} />}
      {page === 'Document expiry' && (
        <DocumentExpiry
          cards={cards}
          days={preferences.expiryDays}
          onDays={(expiryDays) => updatePreferences({ expiryDays })}
          onOpen={onOpenDocument}
        />
      )}
      {page === 'Plans & upgrade' && <Plans />}
      {page === 'Personalization' && (
        <div className="personalization">
          <section>
            <h2>{t('App layout')}</h2>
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
                    {layout === 'cards' ? t('Cards') : t('Compact list')}
                  </span>
                </button>
              ))}
            </div>
            <p>
              {workspace
                ? t('Choose how cards appear on phones. The workspace uses a split view.')
                : t('Applies to all cards across Pocket Vault.')}
            </p>
          </section>
          <section>
            <h2>{t('Appearance')}</h2>
            <div
              className="theme-switch tw:grid tw:grid-cols-3"
              role="group"
              aria-label={t('Appearance')}
            >
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <button
                  key={mode}
                  aria-pressed={theme === mode}
                  onClick={() => onThemeChange(mode)}
                >
                  {t(mode)}
                </button>
              ))}
            </div>
          </section>

          {preferences.layout === 'cards' && (
            <section>
              <div className="settings-heading">
                <h2>{t('Leather color')}</h2>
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
          <section>
            <h2>{t('Comfort')}</h2>
            <div className="wallet-panel">
              {'vibrate' in navigator && toggle('haptics', 'Gentle haptics')}
              {toggle('reduceMotion', 'Reduce motion')}
              {toggle('largeText', 'Larger text')}
              {toggle('tapToEdit', 'Tap saved answers to edit in cards')}
            </div>
          </section>
          <button className="primary-action" onClick={onBack}>
            {t('View Home')}
          </button>
        </div>
      )}
      {page === 'Security' && (
        <>
          <div className="wallet-panel">
            <DeviceUnlockSettings session={session} />
            <details open={recovery || undefined}>
              <summary className="data-row">
                <KeyRound size={21} /> {t('Change password')}{' '}
                <ChevronRight className="tw:ml-auto" size={18} />
              </summary>
              <p>
                {t(
                  'Have your recovery key ready. Lock the vault, then choose “Forgot your password?” to set a new password with that key.',
                )}{' '}
              </p>
            </details>
          </div>
          <h2 className="settings-subheading">{t('Privacy')}</h2>
          <div className="wallet-panel">
            {toggle('conceal', 'Hide again after 15 seconds')}
            {toggle('shield', 'Hide when backgrounded')}
            {frequency('clipboardSeconds', 'Clear clipboard', clipboardIntervals)}
          </div>
          <p>
            {t(
              'When enabled, Pocket Vault tries to clear copied answers after the delay or when you lock. Keep the app active and allow clipboard access. Clipboard history may retain copies. Recovery keys use a maximum of 30 seconds even when this is off.',
            )}{' '}
          </p>
          <p>{t('App switcher previews depend on your device.')}</p>
        </>
      )}
      {page === 'Lock' && (
        <>
          <div className="wallet-panel">
            <WalletPicker
              variant="row"
              label={t('Auto-lock')}
              icon={<Timer size={21} />}
              value={autoLockMinutes}
              onChange={onAutoLockMinutesChange}
              options={lockIntervals.map((value) => ({
                value,
                label: value ? value + t(' min', ' मिनट') : t('Never', 'कभी नहीं'),
              }))}
            />
            {!autoLockMinutes && (
              <small>{t('Auto-lock is off. Lock your vault before leaving this device.')}</small>
            )}
            {toggle('lockOnExit', t('Lock when backgrounded', 'ऐप पीछे जाते ही लॉक करें'))}
          </div>
          <button className="primary-action tw:mt-5" onClick={onLock}>
            {t('Lock vault')}
          </button>
        </>
      )}
      {page === 'Data' && (
        <>
          <div className="wallet-panel action-list tw:mb-4">
            <button onClick={() => setExporting(true)}>
              <FileDown size={17} />
              {t('Export details as PDF')}
            </button>
            <button onClick={onBin}>
              <Trash2 size={17} />
              {t('Recycle bin')}
            </button>
            <button onClick={onScan}>
              <ScanLine size={17} />
              {t('Scan a document')}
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
          <ResetApp
            onErase={onErase}
            onResetAppearance={() => {
              updatePreferences({
                layout: 'cards',
                leather: 'Cognac',
                largeText: false,
                tapToEdit: false,
                reduceMotion: false,
              })
              onThemeChange('light')
            }}
          />
        </>
      )}
      {page === 'Storage' && <StoragePanel {...storage} />}
      {page === 'Categories' && (
        <div className="settings-extra">
          <section className="profile-group mobile-category-settings">
            <p>{t('Organise your cards. Deleting a category moves its cards to Personal.')}</p>
            <div className="mobile-category-add">
              <input
                aria-label={t('New category name')}
                value={newCategory}
                maxLength={40}
                onChange={(event) => setNewCategory(event.target.value)}
                placeholder={t('New category')}
              />
              <button type="button" onClick={addCategory} disabled={!newCategory.trim()}>
                <Plus size={15} /> {t('Add')}
              </button>
            </div>
            <ul>
              {categories.map((category) => (
                <li key={category}>
                  <span>{category}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRenaming(category)
                      setDraftName(category)
                    }}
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
      {renaming && (
        <WalletSheet title={t('Rename category')} onClose={() => setRenaming(undefined)}>
          <form
            className="tw:grid tw:gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              if (!draftName.trim() || taken) return
              onCategoriesChange(
                categories.map((item) => (item === renaming ? draftName.trim() : item)),
              )
              setRenaming(undefined)
            }}
          >
            <label className="form-label">
              {t('Category name')}{' '}
              <input
                maxLength={40}
                required
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
              />
            </label>
            {taken && <p role="alert">{t('That category already exists.')}</p>}
            <button
              className="primary-action"
              disabled={taken || !draftName.trim() || renaming === draftName.trim()}
            >
              {t('Save changes')}
            </button>
          </form>
        </WalletSheet>
      )}
      {page === 'App' && (
        <div className="settings-extra">
          <div className="tw:text-center tw:mb-5">
            <WalletLogo className="tw:mx-auto tw:block tw:w-20" />
            <h2>Pocket Vault</h2>
            <AppInformation />
            <div className="wallet-panel tw:mb-4">
              <p role="status" className="tw:pt-3">
                {offlineMessages[offlineStatus]}
              </p>
            </div>
          </div>
          {showInstallOption && (
            <section className="profile-group app-install-settings">
              <h2>{t('Install app')}</h2>
              <p>{t('Add Pocket Vault to your device for a convenient app-like experience.')}</p>
              <button
                className="profile-secondary"
                type="button"
                onClick={() => {
                  void onInstall()
                }}
              >
                <Download size={17} />
                {t('Install Pocket Vault')}
              </button>
              <small>
                {t(
                  'If the install prompt is not available, open your browser menu and choose Install app or Add to Home screen.',
                )}{' '}
              </small>
            </section>
          )}
        </div>
      )}
      {exporting && (
        <ExportDetails
          cards={cards}
          title={t('Selected details')}
          onClose={() => setExporting(false)}
        />
      )}
    </>
  )
  return (
    <main className="mobile-content settings-screen">
      <PageHeader
        title={workspace ? t('Settings') : t(page)}
        onBack={workspace ? onBack : () => changePage(null)}
        action={!workspace && (page === 'Personalization' ? <LanguageButton full /> : action)}
      />
      {workspace ? (
        <div className="settings-split">
          <nav className="settings-menu" aria-label={t('Settings sections')}>
            {navigation}
          </nav>
          <section aria-label={t(page)} className="settings-detail">
            {action ? (
              <div className="settings-heading">
                <h2>{t(page)}</h2>
                {action}
              </div>
            ) : (
              <h2>{t(page)}</h2>
            )}
            {details}
          </section>
        </div>
      ) : (
        details
      )}
    </main>
  )
}
