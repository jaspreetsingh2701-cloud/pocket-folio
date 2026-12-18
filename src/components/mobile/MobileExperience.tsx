import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { serializeVaultSession } from '../../security/vaultLifecycle'
import type { VaultDescriptor, VaultSession } from '../../security/vaultLifecycle'
import { VaultAccess } from './VaultAccess'
import { Check, Search, Settings, UserRound } from 'lucide-react'
import { MobileAllCards } from './MobileAllCards'
import { MobileCardEditor } from './MobileCardEditor'
import { MobileEmploymentHistory } from './MobileEmploymentHistory'
import { MobileFieldEditor } from './MobileFieldEditor'
import { MobileForms } from './MobileForms'
import { MobileProfile } from './MobileProfile'
import { MobileSearch } from './MobileSearch'
import { MobileWalletDetail } from './MobileWalletDetail'
import { MobileWalletHome } from './MobileWalletHome'
import { MobileWelcome } from './MobileWelcome'
import { quickSets, wallets, type EmploymentRecord, type FormTemplate, type Wallet, type WalletAttachment, type WalletField } from './mobileData'
import './mobile.css'
import type { MobileAppData } from './mobileDatabase'
import { clearLegacyAppData, loadAppData, loadEncryptedAppData, saveEncryptedAppData, saveVaultDescriptor } from './mobileDatabase'

type Screen = 'Home' | 'Forms' | 'AllCards' | 'WalletDetail' | 'CardEditor' | 'FieldEditor' | 'EmploymentHistory' | 'Search'
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> }
function getLocalStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

const DEFAULT_CATEGORIES = ['Personal', 'Identity', 'Finance', 'Work', 'Documents']

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}


function normalizeWallets(wallets: Wallet[]): Wallet[] {
  const normalized: Wallet[] = wallets.map((wallet): Wallet => {
    if (wallet.id !== 'work' || wallet.subcards?.length) return { ...wallet, category: wallet.category ?? (wallet.id === 'id' ? 'Identity' : wallet.id === 'pay' || wallet.id === 'pf' ? 'Finance' : wallet.id === 'work' ? 'Work' : 'Personal') }
    const children: Wallet[] = []
    if (wallet.fields.length) children.push({ id: 'work-current-employment', title: 'Current employment', owner: wallet.owner, tone: wallet.tone, fields: wallet.fields })
    for (const record of wallet.employmentHistory ?? []) {
      const fields: WalletField[] = [
        { id: makeId(), label: 'Company', value: record.company },
        { id: makeId(), label: 'Joining date', value: record.joiningDate },
        { id: makeId(), label: 'Exit date', value: record.exitDate ?? record.lastWorkingDay ?? '' },
        { id: makeId(), label: 'Work location', value: record.workLocation ?? '' },
        { id: makeId(), label: 'Address', value: record.address ?? '' },
        ...(record.hasUan && record.memberId ? [{ id: makeId(), label: 'Member ID', value: record.memberId, sensitive: true }] : []),
        { id: makeId(), label: 'Designation on exit', value: record.designationOnExit ?? '' },
        { id: makeId(), label: 'Last drawn salary', value: record.lastDrawnSalary ?? '', sensitive: true },
      ].filter((field) => field.value)
      children.push({ id: makeId(), title: record.company, owner: wallet.owner, tone: wallet.tone, fields })
    }
    return { ...wallet, category: wallet.category ?? 'Work', fields: [], subcards: children }
  })
  return normalized
}

interface MobileExperienceProps {
  renderDesktop?: (data: { cards: Wallet[]; profileName: string }) => ReactNode
}

export function MobileExperience({ renderDesktop }: MobileExperienceProps) {
  const [profileName, setProfileName] = useState('')
  const [mobileTheme, setMobileTheme] = useState<'light' | 'dark'>(() => {
    try { return localStorage.getItem('pocket-folio-theme') === 'dark' ? 'dark' : 'light' } catch { return 'light' }
  })
  const [storageReady, setStorageReady] = useState(false)
  const [vault, setVault] = useState<VaultDescriptor | null>(null)
  const [vaultSession, setVaultSession] = useState<VaultSession | null>(null)
  const [vaultError, setVaultError] = useState('')
  const [screen, setScreen] = useState<Screen>('Home')
  const [cards, setCards] = useState<Wallet[]>(wallets)
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES)
  const [savedForms, setSavedForms] = useState<FormTemplate[]>([])
  const [editingForm, setEditingForm] = useState<FormTemplate | null>(null)
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null)
  const [selectedSubcardId, setSelectedSubcardId] = useState<string | null>(null)
  const [returnToAllCards, setReturnToAllCards] = useState(false)
  const [selectedFields, setSelectedFields] = useState<string[]>([])
  const [selectedCustomFields, setSelectedCustomFields] = useState<WalletField[]>([])
  const [profilePage, setProfilePage] = useState<'profile' | 'settings' | null>(null)
  const [searchReturnScreen, setSearchReturnScreen] = useState<Screen>('Home')
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [cardEditorReturnScreen, setCardEditorReturnScreen] = useState<Screen>('Home')
  const [editingField, setEditingField] = useState<WalletField | null>(null)
  const [notice, setNotice] = useState('')
  const [autoLockMinutes, setAutoLockMinutes] = useState(() => {
    try { const value = Number(localStorage.getItem('pocket-folio-auto-lock-minutes')); return [0, 5, 10, 15, 30].includes(value) ? value : 5 } catch { return 5 }
  })
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(() => window.matchMedia?.('(display-mode: standalone)').matches ?? false)
  const lastActivityRef = useRef(0)
  useEffect(() => {
    lastActivityRef.current = Date.now()
  }, [])
  const lockInProgressRef = useRef(false)
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve())
  const persistVaultData = useCallback((data: MobileAppData, descriptor: VaultDescriptor, session: VaultSession) => {
    const operation = persistQueueRef.current.catch(() => undefined).then(async () => {
      await saveEncryptedAppData(data, session)
      await saveVaultDescriptor(descriptor, session)
    })
    persistQueueRef.current = operation
    return operation
  }, [])

  const parentWallet = cards.find((wallet) => wallet.id === selectedWalletId) ?? null
  const selectedWallet = selectedSubcardId
    ? parentWallet?.subcards?.find((wallet) => wallet.id === selectedSubcardId) ?? null
    : parentWallet
  const allFields = useMemo(() => cards.flatMap((wallet) => [...wallet.fields, ...(wallet.subcards ?? []).flatMap((child) => child.fields)]), [cards])
  const expiryAlerts = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const horizon = new Date(today)
    horizon.setDate(horizon.getDate() + 30)
    return cards.filter((card) => !card.archived).flatMap((card) => [
      ...card.fields.map((field) => ({ card, child: null as Wallet | null, field })),
      ...(card.subcards ?? []).flatMap((child) => child.fields.map((field) => ({ card, child, field }))),
    ]).filter(({ field }) => field.expiresOn && new Date(field.expiresOn + 'T00:00:00') <= horizon)
  }, [cards])
  const pickedFields = [...allFields.filter((field) => selectedFields.includes(field.id)), ...selectedCustomFields]
  const employmentWallet = cards.find((wallet) => wallet.id === 'work')

  const handleVaultUnlocked = async (descriptor: VaultDescriptor, session: VaultSession, isNewVault: boolean) => {
    setStorageReady(false)
    setVaultError('')
    try {
      let data: MobileAppData
      if (isNewVault) {
        data = await loadAppData({ storage: getLocalStorage(), defaultWallets: wallets })
        await saveEncryptedAppData(data, session)
        await saveVaultDescriptor(descriptor, session)
        await clearLegacyAppData(getLocalStorage())
      } else {
        data = await loadEncryptedAppData(session)
        await saveVaultDescriptor(descriptor, session)
      }
      setCards(normalizeWallets(data.wallets))
      setCategories(data.categories?.length ? data.categories : DEFAULT_CATEGORIES)
      setSavedForms(data.forms)
      setProfileName(data.profileName)
      // Start the inactivity window when the vault is actually ready, not when the app first mounted.
      lastActivityRef.current = Date.now()
      setVault(descriptor)
      setVaultSession(session)
      // Keep the unlocked key only for this tab session so a refresh does not
      // force another password prompt. Never persist the password or recovery key.
      try {
        const serializedKey = await serializeVaultSession(session)
        globalThis.sessionStorage?.setItem(`pocket-folio-session:${descriptor.id}`, serializedKey)
      } catch {
        // If session storage is unavailable, normal password unlock remains available.
      }
      setStorageReady(true)
    } catch (error) {
      session.lock()
      console.error('Pocket Folio could not unlock encrypted local data.', error)
      setVaultError('The vault could not be opened. Your existing data has not been removed.')
      setStorageReady(false)
    }
  }

  useEffect(() => {
    if (!storageReady || !vaultSession || !vault) return
    persistVaultData({ wallets: cards, categories, forms: savedForms, profileName }, vault, vaultSession)
      .then(() => setVaultError(''))
      .catch((error: unknown) => {
        console.error('Pocket Folio could not persist encrypted data.', error)
        const quotaExceeded = error instanceof DOMException && error.name === 'QuotaExceededError'
        setVaultError(quotaExceeded
          ? 'Device storage is full. Remove an attachment or free up device storage before making more changes.'
          : 'Changes could not be saved securely. Please keep the app open and try again.')
      })
  }, [cards, categories, savedForms, profileName, storageReady, vault, vaultSession, persistVaultData])

  const changeMobileTheme = (nextTheme: 'light' | 'dark') => {
    setMobileTheme(nextTheme)
    try { localStorage.setItem('pocket-folio-theme', nextTheme) } catch { /* Theme remains active for this session. */ }
  }

  const changeAutoLockMinutes = (minutes: number) => {
    if (![0, 5, 10, 15, 30].includes(minutes)) return
    setAutoLockMinutes(minutes)
    try { localStorage.setItem('pocket-folio-auto-lock-minutes', String(minutes)) } catch { /* Preference remains active for this session. */ }
    lastActivityRef.current = Date.now()
  }

  const handleInstall = async () => {
    if (installPrompt) {
      await installPrompt.prompt()
      await installPrompt.userChoice
      setInstallPrompt(null)
      return
    }
    notify('To install: open Chrome menu (⋮) and choose Install app or Add to Home screen. If unavailable, check that you are using the app’s original localhost address and that its service worker is active.')
  }

  useEffect(() => {
    const onBeforeInstall = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent) }
    const onInstalled = () => { setIsStandalone(true); setInstallPrompt(null) }
    const onDisplayModeChange = (event: MediaQueryListEvent) => setIsStandalone(event.matches)
    const media = window.matchMedia?.('(display-mode: standalone)')
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    media?.addEventListener?.('change', onDisplayModeChange)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
      media?.removeEventListener?.('change', onDisplayModeChange)
    }
  }, [])

  const completeWelcome = (name: string) => {
    setProfileName(name)
    setCards((current) => current.map((wallet) => ({
      ...wallet,
      owner: name,
      fields: wallet.fields.map((field) => field.id === 'full-name' ? { ...field, value: name } : field),
    })))
  }

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 2200)
  }

  const toggleField = (field: WalletField) => {
    setSelectedFields((current) => current.includes(field.id)
      ? current.filter((id) => id !== field.id)
      : [...current, field.id])
  }

  const copyFields = async (fields: WalletField[]) => {
    const values = fields.map((field) => field.value).filter(Boolean)
    const content = values.join('\n')
    try {
      await navigator.clipboard.writeText(content)
      notify(`${values.length} ${values.length === 1 ? 'value' : 'values'} copied`)
    } catch {
      notify('Clipboard access is unavailable in this preview')
    }
  }

  const grabSet = (name: string) => {
    const set = quickSets.find((item) => item.name === name)
    if (!set) return
    const availableIds = new Set(allFields.map((field) => field.id))
    setSelectedFields(set.fields.filter((id) => availableIds.has(id)))
    setSelectedCustomFields([])
    setScreen('Home')
    notify(`${name} selected`)
  }

  const grabSavedForm = (form: FormTemplate) => {
    const availableIds = new Set(allFields.map((field) => field.id))
    setSelectedFields(form.fieldIds.filter((id) => availableIds.has(id)))
    setSelectedCustomFields(form.customFields)
    setScreen('Home')
    notify(`${form.name} selected`)
  }

  const openWallet = (wallet: Wallet, fromAllCards = false) => {
    setSelectedSubcardId(null)
    setSelectedWalletId(wallet.id)
    setReturnToAllCards(fromAllCards)
    setScreen('WalletDetail')
  }

  const goHome = () => {
    setScreen('Home')
    setSelectedWalletId(null)
    setSelectedSubcardId(null)
    setEditingCardId(null)
    setEditingField(null)
    setProfilePage(null)
  }

  const returnFromDetail = () => {
    if (selectedSubcardId) { setSelectedSubcardId(null); return }
    setScreen(returnToAllCards ? 'AllCards' : 'Home')
    setSelectedWalletId(null)
  }

  const addSubcard = () => {
    if (!parentWallet || selectedSubcardId) return
    const title = window.prompt('Name this subcard')?.trim()
    if (!title) return
    const child: Wallet = { id: makeId(), title, owner: parentWallet.owner, tone: parentWallet.tone, fields: [] }
    setCards((current) => current.map((wallet) => wallet.id === parentWallet.id
      ? { ...wallet, subcards: [...(wallet.subcards ?? []), child] } : wallet))
    notify(`${title} added`)
  }

  const reorderCards = (nextCards: Wallet[]) => setCards(nextCards)

  const togglePinnedCard = (card: Wallet) => setCards((current) => current.map((item) => item.id === card.id ? { ...item, pinned: !item.pinned, updatedAt: new Date().toISOString() } : item))

  const archiveCard = (card: Wallet) => {
    if (!window.confirm('Archive “' + card.title + '”? It will be hidden from your home screen and search, but can be restored from All cards.')) return
    setCards((current) => current.map((item) => item.id === card.id ? { ...item, archived: true, pinned: false, updatedAt: new Date().toISOString() } : item))
    notify(card.title + ' archived')
  }

  const restoreCard = (card: Wallet) => {
    setCards((current) => current.map((item) => item.id === card.id ? { ...item, archived: false, updatedAt: new Date().toISOString() } : item))
    notify(card.title + ' restored')
  }

  const duplicateCard = (card: Wallet) => {
    const cloneWallet = (source: Wallet): Wallet => ({
      ...source,
      id: makeId(),
      pinned: false,
      archived: false,
      updatedAt: new Date().toISOString(),
      fields: source.fields.map((field) => ({ ...field, id: makeId(), attachments: (field.attachments ?? []).map((attachment) => ({ ...attachment, id: makeId() })) })),
      subcards: source.subcards?.map((child) => cloneWallet(child)),
    })
    const copy = cloneWallet(card)
    copy.title = card.title + ' copy'
    setCards((current) => [...current, copy])
    notify(copy.title + ' created')
  }

  const moveField = (field: WalletField, direction: -1 | 1) => {
    if (!selectedWalletId) return
    const reorder = (items: WalletField[]) => {
      const next = [...items]
      const from = next.findIndex((item) => item.id === field.id)
      const to = from + direction
      if (from < 0 || to < 0 || to >= next.length) return items
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    }
    setCards((current) => current.map((wallet) => {
      if (wallet.id !== selectedWalletId) return wallet
      if (selectedSubcardId) return { ...wallet, updatedAt: new Date().toISOString(), subcards: (wallet.subcards ?? []).map((child) => child.id === selectedSubcardId ? { ...child, updatedAt: new Date().toISOString(), fields: reorder(child.fields) } : child) }
      return { ...wallet, updatedAt: new Date().toISOString(), fields: reorder(wallet.fields) }
    }))
  }

  const saveCard = (title: string, tone: string, category: string) => {
    if (editingCardId) {
      setCards((current) => current.map((wallet) => wallet.id === editingCardId ? { ...wallet, title, tone, category, updatedAt: new Date().toISOString() } : wallet))
      setSelectedWalletId(editingCardId)
      setScreen('WalletDetail')
      setEditingCardId(null)
      return
    }
    const id = makeId()
    setCards((current) => [...current, { id, title, owner: cards[0]?.owner ?? '', tone, category, fields: [], updatedAt: new Date().toISOString() }])
    setSelectedWalletId(id)
    setReturnToAllCards(cardEditorReturnScreen === 'AllCards')
    setScreen('WalletDetail')
  }

  const addAttachment = async (field: WalletField, file: File) => {
    if (!selectedWalletId || !selectedWallet) return
    const isSupportedType = file.type === 'application/pdf' || (file.type.startsWith('image/') && file.type !== 'image/svg+xml')
    if (file.size > 20 * 1024 * 1024) {
      notify('Each file must be 20 MB or smaller')
      return
    }
    if (!isSupportedType) {
      notify('Choose a PDF or supported image file')
      return
    }
    try {
      try {
        if (navigator.storage?.estimate) {
          const estimate = await navigator.storage.estimate()
          const available = (estimate.quota ?? 0) - (estimate.usage ?? 0)
          if (estimate.quota && available < file.size * 1.4) {
            notify('There may not be enough device storage for this file. Free up space or choose a smaller file.')
            return
          }
        }
      } catch {
        // Quota estimates are advisory; IndexedDB remains the final authority.
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read file'))
        reader.onerror = () => reject(reader.error ?? new Error('Could not read file'))
        reader.readAsDataURL(file)
      })
      const attachment: WalletAttachment = {
        id: makeId(),
        name: file.name.slice(0, 255),
        mimeType: file.type,
        size: file.size,
        createdAt: new Date().toISOString(),
        dataUrl,
      }
      setCards((current) => current.map((wallet) => {
        if (wallet.id !== selectedWalletId) return wallet
        if (selectedSubcardId) return {
          ...wallet,
          updatedAt: new Date().toISOString(),
          subcards: (wallet.subcards ?? []).map((child) => child.id !== selectedSubcardId ? child : {
            ...child,
            updatedAt: new Date().toISOString(),
            fields: child.fields.map((item) => item.id === field.id
              ? { ...item, attachments: [...(item.attachments ?? []), attachment] }
              : item),
          }),
        }
        return {
          ...wallet,
          updatedAt: new Date().toISOString(),
          fields: wallet.fields.map((item) => item.id === field.id
            ? { ...item, attachments: [...(item.attachments ?? []), attachment] }
            : item),
        }
      }))
      notify('File added. Encrypting and saving to your vault…')
    } catch {
      notify('Could not read this file. Please try another one.')
    }
  }

  const deleteAttachment = (field: WalletField, attachment: WalletAttachment) => {
    if (!selectedWalletId || !window.confirm(`Delete “${attachment.name}” attached to “${field.label}”?`)) return
    setCards((current) => current.map((wallet) => {
      if (wallet.id !== selectedWalletId) return wallet
      if (selectedSubcardId) return {
        ...wallet,
        updatedAt: new Date().toISOString(),
        subcards: (wallet.subcards ?? []).map((child) => child.id !== selectedSubcardId ? child : {
          ...child,
          updatedAt: new Date().toISOString(),
          fields: child.fields.map((item) => item.id === field.id
            ? { ...item, attachments: (item.attachments ?? []).filter((file) => file.id !== attachment.id) }
            : item),
        }),
      }
      return {
        ...wallet,
        updatedAt: new Date().toISOString(),
        fields: wallet.fields.map((item) => item.id === field.id
          ? { ...item, attachments: (item.attachments ?? []).filter((file) => file.id !== attachment.id) }
          : item),
      }
    }))
    notify('Attachment deleted')
  }

  const deleteField = (field: WalletField) => {
    if (!selectedWalletId || selectedWalletId === 'work') return
    if (selectedWalletId === 'id' && ['full-name', 'email', 'mobile'].includes(field.id)) return
    if (selectedWalletId === 'pay' && ['ctc', 'fixed', 'variable'].includes(field.id)) return
    if (selectedWalletId === 'pf' && field.id === 'uan') return
    const attachmentCount = field.attachments?.length ?? 0
    const confirmation = attachmentCount
      ? `Delete “${field.label}” and its ${attachmentCount} attached ${attachmentCount === 1 ? 'file' : 'files'}? The field and its attachments will be permanently deleted. This cannot be undone.`
      : `Delete “${field.label}”? This field has no attachments. This cannot be undone.`
    if (!window.confirm(confirmation)) return
    setCards((current) => current.map((wallet) => {
      if (wallet.id !== selectedWalletId) return wallet
      if (selectedSubcardId) return {
        ...wallet,
        subcards: (wallet.subcards ?? []).map((child) => child.id === selectedSubcardId
          ? { ...child, updatedAt: new Date().toISOString(), fields: child.fields.filter((item) => item.id !== field.id) }
          : child),
      }
      return { ...wallet, updatedAt: new Date().toISOString(), fields: wallet.fields.filter((item) => item.id !== field.id) }
    }))
    setSelectedFields((current) => current.filter((id) => id !== field.id))
    notify(`${field.label} deleted`)
  }

  const deleteCard = () => {
    if (!selectedWalletId || ['id', 'pay', 'pf', 'work'].includes(selectedWalletId)) return
    const card = cards.find((wallet) => wallet.id === selectedWalletId)
    if (!card || !window.confirm(`Delete “${card.title}” and all its saved values? This cannot be undone.`)) return
    setCards((current) => current.filter((wallet) => wallet.id !== selectedWalletId))
    setSelectedFields([])
    goHome()
    notify(`${card.title} deleted`)
  }

  const saveField = (label: string, value: string, type: WalletField['type'] = 'input', options: string[] = [], expiresOn?: string) => {
    if (!selectedWalletId) return
    const fieldId = editingField?.id ?? makeId()
    setCards((current) => current.map((wallet) => {
      if (wallet.id !== selectedWalletId) return wallet
      const field: WalletField = { id: fieldId, label, value, type, options: type === 'radio' ? options : undefined, sensitive: type === 'password' ? true : editingField?.sensitive, attachments: editingField?.attachments, expiresOn: expiresOn || undefined, updatedAt: new Date().toISOString() }
      if (selectedSubcardId) return { ...wallet, updatedAt: new Date().toISOString(), subcards: (wallet.subcards ?? []).map((child) => child.id !== selectedSubcardId ? child : (editingField ? { ...child, updatedAt: new Date().toISOString(), fields: child.fields.map((item) => item.id === fieldId ? field : item) } : { ...child, updatedAt: new Date().toISOString(), fields: [...child.fields, field] })) }
      return editingField ? { ...wallet, updatedAt: new Date().toISOString(), fields: wallet.fields.map((item) => item.id === fieldId ? field : item) } : { ...wallet, updatedAt: new Date().toISOString(), fields: [...wallet.fields, field] }
    }))
    setEditingField(null)
    setScreen('WalletDetail')
  }

  const addEmploymentRecord = (record: EmploymentRecord) => {
    setCards((current) => current.map((wallet) => wallet.id === 'work'
      ? { ...wallet, updatedAt: new Date().toISOString(), employmentHistory: [...(wallet.employmentHistory ?? []), record] }
      : wallet))
    notify('Employment details added')
  }

  const saveForm = (form: FormTemplate) => {
    setSavedForms((current) => current.some((item) => item.id === form.id)
      ? current.map((item) => item.id === form.id ? form : item)
      : [...current, form])
    setEditingForm(null)
    setScreen('Home')
    notify(`${form.name} saved`)
  }

  const deleteSavedForm = (form: FormTemplate) => {
    if (!window.confirm(`Delete the saved form “${form.name}”? This will not delete any vault fields.`)) return
    setSavedForms((current) => current.filter((item) => item.id !== form.id))
    notify(`${form.name} deleted`)
  }

  const clearPickedFields = () => {
    setSelectedFields([])
    setSelectedCustomFields([])
  }

  const openCardEditor = (wallet?: Wallet) => {
    setCardEditorReturnScreen(wallet ? 'WalletDetail' : screen)
    setEditingCardId(wallet?.id ?? null)
    setScreen('CardEditor')
  }

  const openFieldEditor = (field?: WalletField) => {
    setEditingField(field ?? null)
    setScreen('FieldEditor')
  }

  const openEmploymentHistory = () => {
    setProfilePage(null)
    setSelectedWalletId('work')
    setScreen('EmploymentHistory')
  }

  const lockVault = useCallback(async () => {
    if (!vaultSession || !vault || lockInProgressRef.current) return
    lockInProgressRef.current = true
    try {
      await persistVaultData({ wallets: cards, categories, forms: savedForms, profileName }, vault, vaultSession)
      vaultSession.lock()
      try { globalThis.sessionStorage?.removeItem(`pocket-folio-session:${vault.id}`) } catch { /* Storage may be unavailable. */ }
      setVaultSession(null)
      setStorageReady(false)
      setCards([])
      setCategories(DEFAULT_CATEGORIES)
      setSavedForms([])
      setProfileName('')
      setSelectedFields([])
      setSelectedCustomFields([])
      setSelectedWalletId(null)
      setProfilePage(null)
      setNotice('')
    } catch (error) {
      console.error('Pocket Folio could not save before locking the vault.', error)
      setVaultError('The vault could not be locked because the latest changes could not be saved. It remains open.')
    } finally {
      lockInProgressRef.current = false
    }
  }, [vaultSession, vault, cards, categories, savedForms, profileName, persistVaultData])

  useEffect(() => {
    if (!vaultSession || !storageReady) return
    if (autoLockMinutes === 0) return
    const inactivityMs = autoLockMinutes * 60 * 1000
    let timeoutId: number | undefined
    const clearTimer = () => { if (timeoutId !== undefined) window.clearTimeout(timeoutId); timeoutId = undefined }
    const checkAndSchedule = () => {
      clearTimer()
      const remaining = inactivityMs - (Date.now() - lastActivityRef.current)
      if (remaining <= 0) { void lockVault(); return }
      timeoutId = window.setTimeout(checkAndSchedule, remaining)
    }
    const recordActivity = () => {
      if (document.visibilityState !== 'visible') return
      lastActivityRef.current = Date.now()
      checkAndSchedule()
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkAndSchedule()
      else clearTimer()
    }
    // Android/PWA app switching can resume through page lifecycle or window focus
    // without delivering the visibility event consistently. Re-check elapsed wall time
    // on every resume signal, but do not treat returning to the app as user activity.
    const handleResume = () => {
      if (document.visibilityState === 'visible') checkAndSchedule()
    }
    const handlePageHide = () => clearTimer()
    const activityEvents: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'mousemove']
    activityEvents.forEach((eventName) => window.addEventListener(eventName, recordActivity, { passive: true }))
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pageshow', handleResume)
    window.addEventListener('focus', handleResume)
    window.addEventListener('pagehide', handlePageHide)
    checkAndSchedule()
    return () => {
      clearTimer()
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, recordActivity))
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pageshow', handleResume)
      window.removeEventListener('focus', handleResume)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [vaultSession, storageReady, lockVault, autoLockMinutes])

  const restoreBackupIntoApp = async (descriptor: VaultDescriptor, session: VaultSession) => {
    const data = await loadEncryptedAppData(session)
    setCards(normalizeWallets(data.wallets))
    setCategories(data.categories?.length ? data.categories : DEFAULT_CATEGORIES)
    setSavedForms(data.forms)
    setProfileName(data.profileName)
    setVault(descriptor)
    setVaultSession(session)
    try {
      const serializedKey = await serializeVaultSession(session)
      globalThis.sessionStorage?.setItem(`pocket-folio-session:${descriptor.id}`, serializedKey)
    } catch {
      // Backup restore still works; the user may need to unlock again after refresh.
    }
    setStorageReady(true)
  }

  const openSearch = () => { setSearchReturnScreen(screen); setProfilePage(null); setScreen('Search') }
  const closeSearch = () => setScreen(searchReturnScreen)

  const openProfile = (page: 'profile' | 'settings') => {
    setSelectedWalletId(null)
    setProfilePage(page)
  }

  const editingWallet = editingCardId ? cards.find((wallet) => wallet.id === editingCardId) : undefined

  if (!vaultSession || !storageReady) {
    return <div className="mobile-experience vault-locked" data-theme={mobileTheme}><div className="mobile-shell">
      <VaultAccess onUnlocked={handleVaultUnlocked} />
      {vaultError && <p className="vault-access-error" role="alert">{vaultError}</p>}
    </div></div>
  }

  return (
    <>
    <div className="mobile-experience" data-theme={mobileTheme}>
      <div className={`mobile-shell${profilePage ? ' profile-mode' : ''}`}>
        {!profileName ? <MobileWelcome onContinue={completeWelcome} /> : <>
        <header className={`mobile-header${profilePage ? ' profile-open' : ''}`}>
          <button className="mobile-wordmark" onClick={goHome} aria-label="Go to wallet home">
            <span>{profilePage ? 'One-page profile' : `${profileName}’s pocket`}</span>
          </button>
          {profilePage
            ? <button className="mobile-all-in-one profile-close" onClick={() => setProfilePage(null)}>Close</button>
            : <div className="mobile-header-actions"><button className="mobile-icon-nav" aria-label="Search" title="Search" onClick={openSearch}><Search size={19} /></button><button className="mobile-icon-nav" aria-label="Profile" title="Profile" onClick={() => openProfile('profile')}><UserRound size={19} /></button><button className="mobile-icon-nav" aria-label="Settings" title="Settings" onClick={() => openProfile('settings')}><Settings size={19} /></button></div>}
        </header>

        {!profilePage && screen === 'Home' && expiryAlerts.length > 0 && <button className="expiry-reminder-banner" onClick={() => {
          const item = expiryAlerts[0]
          setSelectedWalletId(item.card.id)
          setSelectedSubcardId(item.child?.id ?? null)
          setScreen('WalletDetail')
        }}>
          <strong>{expiryAlerts.length} expiry {expiryAlerts.length === 1 ? 'reminder' : 'reminders'}</strong>
          <span>{expiryAlerts[0].field.label} · {expiryAlerts[0].card.title} · {expiryAlerts[0].field.expiresOn}</span>
        </button>}

        {profilePage ? (
          <MobileProfile page={profilePage} cards={cards} profileName={profileName} fields={allFields} categories={categories} onCategoriesChange={(next) => { const removed = categories.filter((item) => !next.includes(item)); const added = next.filter((item) => !categories.includes(item)); setCategories(next); setCards((current) => current.map((wallet) => removed.length === 1 && added.length === 1 && wallet.category === removed[0] ? { ...wallet, category: added[0] } : next.includes(wallet.category ?? '') ? wallet : { ...wallet, category: 'Personal' })) }} session={vaultSession} autoLockMinutes={autoLockMinutes} onAutoLockMinutesChange={changeAutoLockMinutes} onRestore={restoreBackupIntoApp} onViewEmploymentHistory={openEmploymentHistory} onLock={lockVault} showInstallOption={!isStandalone} onInstall={handleInstall} theme={mobileTheme} onThemeChange={changeMobileTheme} />
        ) : screen === 'Search' ? (
          <MobileSearch cards={cards} onOpen={(wallet) => openWallet(wallet)} onClose={closeSearch} />
        ) : screen === 'WalletDetail' && selectedWallet ? (
          <MobileWalletDetail wallet={selectedWallet} selectedFields={selectedFields} selectedCount={pickedFields.length} onToggle={toggleField} onBack={returnFromDetail} onCopy={() => copyFields(pickedFields)} onClear={clearPickedFields} onEditCard={() => openCardEditor(selectedWallet)} onEditField={openFieldEditor} onMoveField={moveField} onAddField={() => openFieldEditor()} onDeleteField={deleteField} onDeleteCard={deleteCard} canDeleteCard={!selectedSubcardId && !['id', 'pay', 'pf', 'work'].includes(selectedWallet.id)} canDeleteFields={selectedWalletId !== 'work'} onAddAttachment={addAttachment} onDeleteAttachment={deleteAttachment} onViewEmploymentHistory={openEmploymentHistory} isSubcard={Boolean(selectedSubcardId)} subcards={selectedSubcardId ? [] : parentWallet?.subcards ?? []} onAddSubcard={addSubcard} onOpenSubcard={(child) => setSelectedSubcardId(child.id)} />
        ) : screen === 'EmploymentHistory' ? (
          <MobileEmploymentHistory records={selectedWallet?.employmentHistory ?? employmentWallet?.employmentHistory ?? []} onBack={() => { setSelectedWalletId('work'); setScreen('WalletDetail') }} onAdd={addEmploymentRecord} />
        ) : screen === 'CardEditor' ? (
          <MobileCardEditor wallet={editingWallet} owner={cards[0]?.owner ?? 'Your name'} categories={categories} onSave={saveCard} onCancel={() => { setScreen(editingCardId ? 'WalletDetail' : cardEditorReturnScreen); setEditingCardId(null) }} />
        ) : screen === 'FieldEditor' ? (
          <MobileFieldEditor field={editingField ?? undefined} onSave={saveField} onCancel={() => setScreen('WalletDetail')} />
        ) : screen === 'AllCards' ? (
          <MobileAllCards cards={cards} onOpen={(wallet) => openWallet(wallet, true)} onAdd={() => openCardEditor()} onReorder={reorderCards} onTogglePin={togglePinnedCard} onDuplicate={duplicateCard} onArchive={archiveCard} onRestore={restoreCard} />
        ) : screen === 'Forms' ? (
          <MobileForms fields={allFields} initialForm={editingForm ?? undefined} onNotify={notify} onSave={saveForm} onBack={() => { setEditingForm(null); setScreen('Home') }} />
        ) : (
          <MobileWalletHome userName={profileName} cards={cards} savedForms={savedForms} selectedFields={pickedFields} onOpen={openWallet} onGrabSet={grabSet} onGrabSavedForm={grabSavedForm} onEditSavedForm={(form) => { setEditingForm(form); setScreen('Forms') }} onDeleteSavedForm={deleteSavedForm} onNewForm={() => { setEditingForm(null); setScreen('Forms') }} onShowAllCards={() => setScreen('AllCards')} onAddCard={() => openCardEditor()} onCopy={() => copyFields(pickedFields)} onClear={clearPickedFields} />
        )}

        {notice && <div className="mobile-toast" role="status"><Check size={16} />{notice}</div>}
        {vaultError && <div className="mobile-toast mobile-toast-error" role="alert">{vaultError}</div>}
        </>}
      </div>
    </div>
    {renderDesktop?.({ cards, profileName })}
    </>
  )
}