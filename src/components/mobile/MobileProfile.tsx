import { useCallback, useEffect, useState } from 'react'
import type { VaultSession, VaultDescriptor } from '../../security/vaultLifecycle'
import { MobileBackup } from './MobileBackup'
import { MobileProfilePreview } from './MobileProfilePreview'
import { Database, Download, Eye, EyeOff, Moon, Plus, Pencil, RefreshCw, ShieldCheck, Sun, Trash2 } from 'lucide-react'
import type { Wallet, WalletField } from './mobileData'

interface Props { page: 'profile' | 'settings'; cards: Wallet[]; profileName: string; fields: WalletField[]; categories: string[]; onCategoriesChange: (categories: string[]) => void; session: VaultSession; autoLockMinutes: number; onAutoLockMinutesChange: (minutes: number) => void; onRestore: (vault: VaultDescriptor, session: VaultSession) => Promise<void>; onViewEmploymentHistory: () => void; onLock: () => void; showInstallOption: boolean; onInstall: () => Promise<void>; theme: 'light' | 'dark'; onThemeChange: (theme: 'light' | 'dark') => void }

const groups = [
  { title: 'ID', ids: ['full-name', 'email', 'mobile', 'pan', 'aadhaar', 'driving-license', 'voter-id', 'address'] },
  { title: 'Work', ids: ['company', 'current-employer', 'joining-date', 'exit-date', 'work-location', 'work-address', 'has-uan', 'member-id', 'designation-on-exit', 'last-drawn-salary'] },
  { title: 'Pay', ids: ['ctc', 'fixed', 'variable'] },
  { title: 'EPF', ids: ['uan'] },
]

export function MobileProfile({ page, cards, profileName, fields, categories, onCategoriesChange, session, autoLockMinutes, onAutoLockMinutesChange, onRestore, onViewEmploymentHistory, onLock, showInstallOption, onInstall, theme, onThemeChange }: Props) {
  const [revealed, setRevealed] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [newCategory, setNewCategory] = useState('')
  const [storageEstimate, setStorageEstimate] = useState<{ usage: number; quota: number; persisted: boolean | null } | null>(null)
  const [storageError, setStorageError] = useState('')
  const [storageBusy, setStorageBusy] = useState(false)
  const attachmentBytes = fields.reduce((total, field) => total + (field.attachments ?? []).reduce((sum, file) => sum + file.size, 0), 0)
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
      setStorageError(error instanceof Error ? error.message : 'Could not read browser storage usage.')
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
  useEffect(() => { void Promise.resolve().then(() => refreshStorage()) }, [refreshStorage])
  const formatBytes = (bytes: number) => bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(0)} KB`
    : bytes < 1024 * 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
  const storagePercent = storageEstimate?.quota ? Math.min(100, (storageEstimate.usage / storageEstimate.quota) * 100) : 0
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
    if (category === 'Personal' || !window.confirm(`Delete “${category}”? Cards in this category will move to Personal.`)) return
    onCategoriesChange(categories.filter((item) => item !== category))
  }
  return (
    <main className={`mobile-content profile-screen ${page}-screen`}>
      <div className="profile-page-heading mockup-settings-heading"><span>YOUR DEVICE</span><h1>{page === 'profile' ? 'Your profile' : 'Settings'}</h1><p>{page === 'profile' ? 'Your personal information, together in one place.' : 'Appearance, security and your encrypted backup.'}</p></div>
      {page === 'profile' && <>
      {groups.map((group) => <section className="profile-group" key={group.title}><h2>{group.title}</h2><div className="profile-fields">{group.ids.map((id) => {
        const field = fields.find((item) => item.id === id)
        if (!field) return null
        if (field.id === 'member-id' && fields.find((item) => item.id === 'has-uan')?.value !== 'Yes') return null
        const value = field.sensitive && !revealed ? field.value.replace(/\S(?=.{4})/g, '•') : field.value
        return <div className="profile-field" key={field.id}><small>{field.label}</small><strong>{value}</strong></div>
      })}</div>{group.title === 'Work' && <button className="profile-history-link" onClick={onViewEmploymentHistory}>View older employment details</button>}</section>)}
      <button className="profile-secondary" onClick={() => setPreviewOpen(true)}><Eye size={17} /> Preview complete profile &amp; export PDF</button>
      <button className="profile-secondary" onClick={() => setRevealed((value) => !value)}>{revealed ? <EyeOff size={17} /> : <Eye size={17} />}{revealed ? 'Mask sensitive details' : 'Show full ID numbers'}</button>
      </>}
      {page === 'settings' && <>
      <section className="profile-group appearance-settings"><h2>Appearance</h2><p>Choose how Pocket Folio looks on this device.</p><div className="appearance-theme-options"><button type="button" className={`appearance-theme-option${theme === 'light' ? ' selected' : ''}`} aria-pressed={theme === 'light'} onClick={() => onThemeChange('light')}><span className="appearance-theme-swatch light-swatch"><Sun size={18} /></span><strong>Light</strong><small>Warm sand</small></button><button type="button" className={`appearance-theme-option${theme === 'dark' ? ' selected' : ''}`} aria-pressed={theme === 'dark'} onClick={() => onThemeChange('dark')}><span className="appearance-theme-swatch dark-swatch"><Moon size={18} /></span><strong>Dark</strong><small>Midnight navy</small></button></div></section>
      <section className="profile-group storage-settings">
        <div className="storage-settings-heading"><Database size={18} /><h2>Device storage</h2><button type="button" onClick={() => void handleRefreshStorage()} disabled={storageBusy} aria-label="Refresh storage usage"><RefreshCw size={14} /></button></div>
        {storageEstimate ? <>
          <div className="storage-usage-values"><strong>{formatBytes(storageEstimate.usage)} used</strong><span>{storageEstimate.quota ? `${formatBytes(Math.max(0, storageEstimate.quota - storageEstimate.usage))} available` : 'Available space unknown'}</span></div>
          {storageEstimate.quota > 0 && <small>Estimated browser quota: {formatBytes(storageEstimate.quota)}</small>}
          <div className="storage-meter-track" role="progressbar" aria-label="Browser storage used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(storagePercent)}><span style={{ width: `${storagePercent}%` }} /></div>
          <small>{storagePercent.toFixed(1)}% of estimated browser storage used. This includes Pocket Folio, its offline cache and other data stored for this website.</small>
          <div className="storage-usage-breakdown"><span>Attachments in your vault</span><strong>{formatBytes(attachmentBytes)}</strong></div>
          <div className="storage-persistence-status"><ShieldCheck size={14} />{storageEstimate.persisted ? 'Persistent storage is enabled' : 'Browser may evict site data under storage pressure'}</div>
          {!storageEstimate.persisted && <button className="profile-secondary" type="button" onClick={() => void requestPersistentStorage()} disabled={storageBusy}>Request persistent storage</button>}
        </> : <p>Storage usage will appear when the browser supports storage estimates.</p>}
        {storageError && <small className="storage-error" role="alert">{storageError}</small>}
      </section>
      {showInstallOption && <section className="profile-group app-install-settings"><h2>Install app</h2><p>Add Pocket Folio to your device for a convenient app-like experience.</p><button className="profile-secondary" type="button" onClick={() => { void onInstall() }}><Download size={17} />Install Pocket Folio</button><small>If the install prompt is not available, open your browser menu and choose Install app or Add to Home screen.</small></section>}
      <section className="profile-group auto-lock-settings"><h2>Security</h2><label htmlFor="auto-lock-minutes">Lock vault after inactivity</label><select id="auto-lock-minutes" value={autoLockMinutes} onChange={(event) => onAutoLockMinutesChange(Number(event.target.value))}><option value={5}>5 minutes</option><option value={10}>10 minutes</option><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={0}>Never</option></select><small>Choose Never to disable automatic locking. Use this only on a device you physically control.</small></section>
      <section className="profile-group mobile-category-settings">
        <h2>Categories</h2>
        <p>Organise your cards. Deleting a category moves its cards to Personal.</p>
        <div className="mobile-category-add"><input aria-label="New category name" value={newCategory} maxLength={40} onChange={(event) => setNewCategory(event.target.value)} placeholder="New category" /><button type="button" onClick={addCategory} disabled={!newCategory.trim()}><Plus size={15} /> Add</button></div>
        <ul>{categories.map((category) => <li key={category}><span>{category}</span><button type="button" onClick={() => renameCategory(category)} aria-label={`Rename ${category}`}><Pencil size={14} /></button>{category !== 'Personal' && <button type="button" onClick={() => deleteCategory(category)} aria-label={`Delete ${category}`}><Trash2 size={14} /></button>}</li>)}</ul>
      </section>
      <MobileBackup session={session} onRestored={onRestore} />
      <button className="profile-lock-button" onClick={onLock}>Lock vault</button>
      </>}
      {previewOpen && <MobileProfilePreview cards={cards} profileName={profileName} onClose={() => setPreviewOpen(false)} />}
    </main>
  )
}
