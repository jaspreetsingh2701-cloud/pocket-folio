import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { serializeVaultSession } from '../../security/vaultLifecycle'
import type { VaultDescriptor, VaultSession } from '../../security/vaultLifecycle'
import { VaultAccess } from './VaultAccess'
import { SmartForms, ReviewAnswers } from './SmartForms'
import { DocumentExpiry } from './DocumentExpiry'
import { DocumentScan } from './DocumentScan'
import { readLastBackup } from './backupReminder'
import { changePin, documentDates } from './walletDisplay'
import { Check } from 'lucide-react'
import { usePockets } from './usePockets'
import { Profiles } from './Profiles'
import { TemplateLibrary } from './TemplateLibrary'
import { createCard } from './cardTemplates'
import { homeSets } from './walletSets'
import { makeId, normalizeWallets, keepRecoverableCards, restoreWallet } from './walletRecords'
import { CardActionSheet, RecycleBin, type CardAction } from './CardActions'
import { MobileSettings } from './MobileSettings'
import { useWalletPreferences, useWalletTheme } from './useWalletTheme'
import { MobileAllCards } from './MobileAllCards'
import { MobileCardEditor } from './MobileCardEditor'
import { MobileEmploymentHistory } from './MobileEmploymentHistory'
import { MobileFieldEditor } from './MobileFieldEditor'
import { MobileForms } from './MobileForms'
import { MobileProfile } from './MobileProfile'
import { MobileSearch } from './MobileSearch'
import { MobileWalletDetail } from './MobileWalletDetail'
import { MobileWalletHome, WalletHomeHeader } from './MobileWalletHome'
import { MobileWelcome } from './MobileWelcome'
import {
  type EmploymentRecord,
  type FormTemplate,
  type Wallet,
  type WalletAttachment,
  type WalletField,
} from './mobileData'
import './mobile.css'
import type { MobileAppData } from './mobileDatabase'
import {
  clearLegacyAppData,
  loadAppData,
  loadEncryptedAppData,
  saveEncryptedAppData,
  saveVaultDescriptor,
} from './mobileDatabase'

type Screen =
  | 'Home'
  | 'Profiles'
  | 'AddProfile'
  | 'Templates'
  | 'SmartForms'
  | 'Expiry'
  | 'Scan'
  | 'Bin'
  | 'Forms'
  | 'AllCards'
  | 'WalletDetail'
  | 'CardEditor'
  | 'FieldEditor'
  | 'EmploymentHistory'
  | 'Search'
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}
function getLocalStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

async function readAttachment(file: File): Promise<WalletAttachment> {
  if (
    !file.size ||
    file.size > 20 * 1024 * 1024 ||
    !(
      file.type === 'application/pdf' ||
      (file.type.startsWith('image/') && file.type !== 'image/svg+xml')
    )
  )
    throw Error('Unsupported file')
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Could not read file'))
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

  return attachment
}
interface MobileExperienceProps {
  renderDesktop?: (data: { cards: Wallet[]; profileName: string }) => ReactNode
}

export function MobileExperience({ renderDesktop }: MobileExperienceProps) {
  const {
    active,
    others,
    data: vaultData,
    loadProfiles,
    createProfile,
    switchProfile,
    setCards,
    setSavedForms,
    setCategories,
  } = usePockets()
  const { profileName, wallets: allCards, forms: savedForms, categories } = active
  const [draft, setDraft] = useState<Wallet>()
  const { theme: mobileTheme, preference, changeTheme } = useWalletTheme()
  const [storageReady, setStorageReady] = useState(false)
  const [vault, setVault] = useState<VaultDescriptor | null>(null)
  const [vaultSession, setVaultSession] = useState<VaultSession | null>(null)
  const [vaultError, setVaultError] = useState('')
  const [screen, setScreen] = useState<Screen>('Home')
  const cards = useMemo(() => allCards.filter((card) => !card.deletedAt), [allCards])
  const [cardAction, setCardAction] = useState<CardAction | null>(null)
  const { preferences, updatePreferences, palette } = useWalletPreferences(mobileTheme)
  const compact = preferences.layout === 'compact'
  const [recent, setRecent] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [focusId, setFocusId] = useState<string>()
  const [formId, setFormId] = useState<string>()
  const [reviewing, setReviewing] = useState(false)
  const [undoId, setUndoId] = useState<string>()
  const [detailOrigin, setDetailOrigin] = useState<Screen>('Home')
  const [fromProfile, setFromProfile] = useState(false)
  const [scanOrigin, setScanOrigin] = useState<Screen>('Home')
  const [settingsOrigin, setSettingsOrigin] = useState(false)
  const [creatingSet, setCreatingSet] = useState(false)
  const noticeTimer = useRef<number>(undefined)
  const clipboardTimer = useRef<number>(undefined)
  const [editingForm, setEditingForm] = useState<FormTemplate | null>(null)
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null)
  const [selectedSubcardId, setSelectedSubcardId] = useState<string | null>(null)
  const [selectedFields, setSelectedFields] = useState<string[]>([])
  const [profilePage, setProfilePage] = useState<'profile' | 'settings' | null>(null)
  const [searchReturnScreen, setSearchReturnScreen] = useState<Screen>('Home')
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [cardEditorReturnScreen, setCardEditorReturnScreen] = useState<Screen>('Home')
  const [editingField, setEditingField] = useState<WalletField | null>(null)
  const [notice, setNotice] = useState('')
  const [autoLockMinutes, setAutoLockMinutes] = useState(() => {
    try {
      const value = Number(localStorage.getItem('pocket-folio-auto-lock-minutes'))
      return [0, 5, 10, 15, 30].includes(value) ? value : 5
    } catch {
      return 5
    }
  })
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(
    () => window.matchMedia?.('(display-mode: standalone)').matches ?? false,
  )
  const lastActivityRef = useRef(0)
  useEffect(() => {
    lastActivityRef.current = Date.now()
  }, [])
  const lockInProgressRef = useRef(false)
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve())
  const persistVaultData = useCallback(
    (data: MobileAppData, descriptor: VaultDescriptor, session: VaultSession) => {
      const operation = persistQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          await saveEncryptedAppData(data, session)
          await saveVaultDescriptor(descriptor, session)
        })
      persistQueueRef.current = operation
      return operation
    },
    [],
  )

  const parentWallet = cards.find((wallet) => wallet.id === selectedWalletId) ?? null
  const selectedWallet = selectedSubcardId
    ? (parentWallet?.subcards?.find((wallet) => wallet.id === selectedSubcardId) ?? null)
    : parentWallet
  const allFields = useMemo(
    () =>
      cards.flatMap((wallet) => [
        ...wallet.fields,
        ...(wallet.subcards ?? []).flatMap((child) => child.fields),
      ]),
    [cards],
  )
  const expiryAlerts = preferences.expiryDays
    ? documentDates(cards).filter((item) => item.days <= preferences.expiryDays)
    : []
  const [today, setToday] = useState(() => Date.now())
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now()
      setToday(now)
      setCards((current) => keepRecoverableCards(current, now))
    }, 60000)
    return () => window.clearInterval(interval)
  }, [setCards])
  const backupDate = vault && (readLastBackup(vault.id) ?? vault.createdAt)
  const backupDue =
    backupDate &&
    preferences.backupDays > 0 &&
    today - Date.parse(backupDate) >= preferences.backupDays * 86400000
  const pickedFields = [...allFields.filter((field) => selectedFields.includes(field.id))]
  const employmentWallet = cards.find((wallet) => wallet.id === 'work')

  const handleVaultUnlocked = useCallback(
    async (descriptor: VaultDescriptor, session: VaultSession, isNewVault: boolean) => {
      setStorageReady(false)
      setVaultError('')
      try {
        let data: MobileAppData
        if (isNewVault) {
          data = await loadAppData({ storage: getLocalStorage(), defaultWallets: [] })
          await saveEncryptedAppData(data, session)
          await saveVaultDescriptor(descriptor, session)
          await clearLegacyAppData(getLocalStorage())
        } else {
          data = await loadEncryptedAppData(session)
          await saveVaultDescriptor(descriptor, session)
        }
        loadProfiles(data)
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
        return true
      } catch (error) {
        session.lock()
        console.error('Pocket Folio could not unlock encrypted local data.', error)
        setVaultError('The vault could not be opened. Your existing data has not been removed.')
        setStorageReady(false)
        return false
      }
    },
    [loadProfiles],
  )

  useEffect(() => {
    if (!storageReady || !vaultSession || !vault) return
    persistVaultData(vaultData, vault, vaultSession)
      .then(() => setVaultError(''))
      .catch((error: unknown) => {
        console.error('Pocket Folio could not persist encrypted data.', error)
        const quotaExceeded = error instanceof DOMException && error.name === 'QuotaExceededError'
        setVaultError(
          quotaExceeded
            ? 'Device storage is full. Remove an attachment or free up device storage before making more changes.'
            : 'Changes could not be saved securely. Please keep the app open and try again.',
        )
      })
  }, [vaultData, storageReady, vault, vaultSession, persistVaultData])

  const changeAutoLockMinutes = (minutes: number) => {
    if (![0, 5, 10, 15, 30].includes(minutes)) return
    setAutoLockMinutes(minutes)
    try {
      localStorage.setItem('pocket-folio-auto-lock-minutes', String(minutes))
    } catch {
      /* Preference remains active for this session. */
    }
    lastActivityRef.current = Date.now()
  }

  const handleInstall = async () => {
    if (installPrompt) {
      await installPrompt.prompt()
      await installPrompt.userChoice
      setInstallPrompt(null)
      return
    }
    notify(
      'To install: open Chrome menu (⋮) and choose Install app or Add to Home screen. If unavailable, check that you are using the app’s original localhost address and that its service worker is active.',
    )
  }

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setIsStandalone(true)
      setInstallPrompt(null)
    }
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

  const notify = (message: string, undo?: string) => {
    window.clearTimeout(noticeTimer.current)
    setUndoId(undo)
    setNotice(message)
    noticeTimer.current = window.setTimeout(
      () => {
        setNotice('')
        setUndoId(undefined)
      },
      undo ? 6000 : 2500,
    )
  }

  const toggleField = (field: WalletField) => {
    setSelectedFields((current) =>
      current.includes(field.id) ? current.filter((id) => id !== field.id) : [...current, field.id],
    )
  }

  const copyFields = async (fields: WalletField[], labels = false) => {
    const values = fields
      .filter((field) => field.value)
      .map((field) => (labels ? field.label + ': ' + field.value : field.value))
    const content = values.join('\n')
    try {
      await navigator.clipboard.writeText(content)
      window.clearTimeout(clipboardTimer.current)
      if (preferences.clipboardSeconds && typeof navigator.clipboard.readText === 'function') {
        clipboardTimer.current = window.setTimeout(async () => {
          if (!document.hasFocus()) return
          try {
            if ((await navigator.clipboard.readText()) === content)
              await navigator.clipboard.writeText('')
          } catch {
            /* The browser may deny clipboard reads. */
          }
        }, preferences.clipboardSeconds * 1000)
      }
      notify(`${values.length} ${values.length === 1 ? 'detail' : 'details'} copied`)
    } catch {
      notify('Clipboard access is unavailable in this preview')
    }
  }

  function markUsed(id: string) {
    setSavedForms((current) => {
      const lastUsed = current.reduce((latest, item) => Math.max(latest, item.lastUsed ?? 0), 0) + 1
      return current.map((set) => (set.id === id ? { ...set, lastUsed } : set))
    })
  }
  function openForms(id?: string) {
    if (id) markUsed(id)
    setFormId(id)
    setScreen('SmartForms')
  }
  function openWallet(wallet: Wallet, section?: Wallet, field?: WalletField) {
    setSelectedWalletId(wallet.id)
    setSelectedSubcardId(section && section.id !== wallet.id ? section.id : null)
    setFocusId(field?.id)
    setRecent((current) => [wallet.id, ...current.filter((id) => id !== wallet.id)].slice(0, 3))
    setFromProfile(profilePage === 'profile')
    setDetailOrigin(screen === 'WalletDetail' ? 'Home' : screen)
    setProfilePage(null)
    setScreen('WalletDetail')
  }
  const openExpiry = () => {
    setSettingsOrigin(profilePage === 'settings')
    setProfilePage(null)
    setScreen('Expiry')
  }
  const openScan = () => {
    setScanOrigin(screen)
    setSettingsOrigin(profilePage === 'settings')
    setProfilePage(null)
    setScreen('Scan')
  }
  const returnToSettings = () => {
    if (settingsOrigin) setProfilePage('settings')
    setScreen('Home')
  }

  const goHome = () => {
    setScreen('Home')
    setFocusId(undefined)
    setSelectedWalletId(null)
    setSelectedSubcardId(null)
    setEditingCardId(null)
    setEditingField(null)
    setProfilePage(null)
  }

  const returnFromDetail = () => {
    if (selectedSubcardId) {
      setSelectedSubcardId(null)
      return
    }
    if (fromProfile) setProfilePage('profile')
    setScreen(detailOrigin)
    setFocusId(undefined)
    setSelectedWalletId(null)
  }

  const addSubcard = (title: string) => {
    if (!parentWallet || selectedSubcardId) return
    if (!title) return
    const child: Wallet = {
      id: makeId(),
      title,
      owner: parentWallet.owner,
      tone: parentWallet.tone,
      fields: [],
    }
    setCards((current) =>
      current.map((wallet) =>
        wallet.id === parentWallet.id
          ? { ...wallet, subcards: [...(wallet.subcards ?? []), child] }
          : wallet,
      ),
    )
    notify(`${title} added`)
  }

  const reorderCards = (next: Wallet[]) =>
    setCards((current) => [...next, ...current.filter((card) => card.deletedAt)])
  const togglePinnedCard = (card: Wallet, replace?: string) =>
    setCards((current) => changePin(current, card.id, replace))
  const archiveCard = (card: Wallet) => {
    if (
      !window.confirm(
        'Archive “' +
          card.title +
          '”? It will be hidden from your home screen and search, but can be restored from All cards.',
      )
    )
      return
    setCards((current) =>
      current.map((item) =>
        item.id === card.id
          ? { ...item, archived: true, pinned: false, updatedAt: new Date().toISOString() }
          : item,
      ),
    )
    notify(card.title + ' archived', card.id)
  }

  const restoreCard = (card: Wallet) => {
    setCards((current) => current.map((item) => (item.id === card.id ? restoreWallet(item) : item)))
    notify(card.title + ' restored')
  }

  const duplicateCard = (card: Wallet) => {
    const cloneWallet = (source: Wallet): Wallet => ({
      ...source,
      id: makeId(),
      pinned: false,
      archived: false,
      updatedAt: new Date().toISOString(),
      fields: source.fields.map((field) => ({
        ...field,
        id: makeId(),
        attachments: (field.attachments ?? []).map((attachment) => ({
          ...attachment,
          id: makeId(),
        })),
      })),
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
    setCards((current) =>
      current.map((wallet) => {
        if (wallet.id !== selectedWalletId) return wallet
        if (selectedSubcardId)
          return {
            ...wallet,
            updatedAt: new Date().toISOString(),
            subcards: (wallet.subcards ?? []).map((child) =>
              child.id === selectedSubcardId
                ? { ...child, updatedAt: new Date().toISOString(), fields: reorder(child.fields) }
                : child,
            ),
          }
        return { ...wallet, updatedAt: new Date().toISOString(), fields: reorder(wallet.fields) }
      }),
    )
  }

  const saveCard = (title: string, tone: string, category: string, icon?: string) => {
    if (editingCardId) {
      setCards((current) =>
        current.map((wallet) =>
          wallet.id === editingCardId
            ? { ...wallet, title, tone, category, icon, updatedAt: new Date().toISOString() }
            : wallet,
        ),
      )
      setSelectedWalletId(editingCardId)
      setScreen('WalletDetail')
      setEditingCardId(null)
      return
    }
    const id = draft?.id ?? makeId()
    if (!categories.includes(category)) setCategories([...categories, category])
    setCards((current) => [
      ...current,
      {
        id,
        title,
        owner: profileName,
        tone,
        icon,
        category,
        fields: draft?.fields ?? [],
        updatedAt: new Date().toISOString(),
      },
    ])
    setDraft(undefined)
    setSelectedSubcardId(null)
    setSelectedWalletId(id)
    setDetailOrigin(cardEditorReturnScreen)
    setFromProfile(false)
    setScreen('WalletDetail')
  }

  async function saveAnswer(target: Wallet, answer: WalletField, file?: File) {
    const attachment = file ? await readAttachment(file) : null
    if (!vaultSession?.isUnlocked) throw Error('Vault locked')
    const updatedAt = new Date().toISOString()
    const field = {
      ...answer,
      updatedAt,
      attachments: attachment ? [...(answer.attachments ?? []), attachment] : answer.attachments,
    }
    const update = (card: Wallet): Wallet => {
      if (card.id === target.id)
        return {
          ...card,
          updatedAt,
          fields: card.fields.some((f) => f.id === field.id)
            ? card.fields.map((f) => (f.id === field.id ? field : f))
            : [...card.fields, field],
        }
      return card.subcards ? { ...card, subcards: card.subcards.map(update) } : card
    }
    setCards((current) => current.map(update))
  }
  const addAttachment = async (field: WalletField, file: File) => {
    if (!selectedWalletId || !selectedWallet) return
    const isSupportedType =
      file.type === 'application/pdf' ||
      (file.type.startsWith('image/') && file.type !== 'image/svg+xml')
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
            notify(
              'There may not be enough device storage for this file. Free up space or choose a smaller file.',
            )
            return
          }
        }
      } catch {
        // Quota estimates are advisory; IndexedDB remains the final authority.
      }
      const attachment = await readAttachment(file)
      setCards((current) =>
        current.map((wallet) => {
          if (wallet.id !== selectedWalletId) return wallet
          if (selectedSubcardId)
            return {
              ...wallet,
              updatedAt: new Date().toISOString(),
              subcards: (wallet.subcards ?? []).map((child) =>
                child.id !== selectedSubcardId
                  ? child
                  : {
                      ...child,
                      updatedAt: new Date().toISOString(),
                      fields: child.fields.map((item) =>
                        item.id === field.id
                          ? { ...item, attachments: [...(item.attachments ?? []), attachment] }
                          : item,
                      ),
                    },
              ),
            }
          return {
            ...wallet,
            updatedAt: new Date().toISOString(),
            fields: wallet.fields.map((item) =>
              item.id === field.id
                ? { ...item, attachments: [...(item.attachments ?? []), attachment] }
                : item,
            ),
          }
        }),
      )
      notify('File added. Encrypting and saving to your vault…')
    } catch {
      notify('Could not read this file. Please try another one.')
    }
  }

  const deleteAttachment = (field: WalletField, attachment: WalletAttachment) => {
    if (
      !selectedWalletId ||
      !window.confirm(`Delete “${attachment.name}” attached to “${field.label}”?`)
    )
      return
    setCards((current) =>
      current.map((wallet) => {
        if (wallet.id !== selectedWalletId) return wallet
        if (selectedSubcardId)
          return {
            ...wallet,
            updatedAt: new Date().toISOString(),
            subcards: (wallet.subcards ?? []).map((child) =>
              child.id !== selectedSubcardId
                ? child
                : {
                    ...child,
                    updatedAt: new Date().toISOString(),
                    fields: child.fields.map((item) =>
                      item.id === field.id
                        ? {
                            ...item,
                            attachments: (item.attachments ?? []).filter(
                              (file) => file.id !== attachment.id,
                            ),
                          }
                        : item,
                    ),
                  },
            ),
          }
        return {
          ...wallet,
          updatedAt: new Date().toISOString(),
          fields: wallet.fields.map((item) =>
            item.id === field.id
              ? {
                  ...item,
                  attachments: (item.attachments ?? []).filter((file) => file.id !== attachment.id),
                }
              : item,
          ),
        }
      }),
    )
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
    setCards((current) =>
      current.map((wallet) => {
        if (wallet.id !== selectedWalletId) return wallet
        if (selectedSubcardId)
          return {
            ...wallet,
            subcards: (wallet.subcards ?? []).map((child) =>
              child.id === selectedSubcardId
                ? {
                    ...child,
                    updatedAt: new Date().toISOString(),
                    fields: child.fields.filter((item) => item.id !== field.id),
                  }
                : child,
            ),
          }
        return {
          ...wallet,
          updatedAt: new Date().toISOString(),
          fields: wallet.fields.filter((item) => item.id !== field.id),
        }
      }),
    )
    setSelectedFields((current) => current.filter((id) => id !== field.id))
    notify(`${field.label} deleted`)
  }

  function deleteCard(card: Wallet) {
    if (['id', 'pay', 'pf', 'work'].includes(card.id)) return
    const deletedAt = new Date().toISOString()
    setCards((current) =>
      current.map((item) => (item.id === card.id ? { ...item, deletedAt, pinned: false } : item)),
    )
    setSelectedFields([])
    if (screen === 'WalletDetail') goHome()
    notify('Moved to recycle bin', card.id)
  }
  const saveField = (
    label: string,
    value: string,
    type: WalletField['type'] = 'input',
    options: string[] = [],
    expiresOn?: string,
    sensitive = false,
  ) => {
    if (!selectedWalletId) return
    const fieldId = editingField?.id ?? makeId()
    setCards((current) =>
      current.map((wallet) => {
        if (wallet.id !== selectedWalletId) return wallet
        const field: WalletField = {
          ...editingField,
          id: fieldId,
          label,
          value,
          type,
          options: type === 'radio' ? options : undefined,
          sensitive: type === 'password' || sensitive,
          attachments: editingField?.attachments,
          expiresOn: expiresOn || undefined,
          updatedAt: new Date().toISOString(),
        }
        if (selectedSubcardId)
          return {
            ...wallet,
            updatedAt: new Date().toISOString(),
            subcards: (wallet.subcards ?? []).map((child) =>
              child.id !== selectedSubcardId
                ? child
                : editingField
                  ? {
                      ...child,
                      updatedAt: new Date().toISOString(),
                      fields: child.fields.map((item) => (item.id === fieldId ? field : item)),
                    }
                  : {
                      ...child,
                      updatedAt: new Date().toISOString(),
                      fields: [...child.fields, field],
                    },
            ),
          }
        return editingField
          ? {
              ...wallet,
              updatedAt: new Date().toISOString(),
              fields: wallet.fields.map((item) => (item.id === fieldId ? field : item)),
            }
          : { ...wallet, updatedAt: new Date().toISOString(), fields: [...wallet.fields, field] }
      }),
    )
    setEditingField(null)
    setScreen('WalletDetail')
  }

  const addEmploymentRecord = (record: EmploymentRecord) => {
    setCards((current) =>
      normalizeWallets(
        current.map((wallet) =>
          wallet.id === 'work'
            ? {
                ...wallet,
                updatedAt: new Date().toISOString(),
                employmentHistory: [...(wallet.employmentHistory ?? []), record],
              }
            : wallet,
        ),
      ),
    )
    notify('Employment details added')
  }

  const saveForm = (form: FormTemplate) => {
    setSavedForms((current) =>
      current.some((item) => item.id === form.id)
        ? current.map((item) => (item.id === form.id ? form : item))
        : [...current, form],
    )
    setEditingForm(null)
    openForms()
    notify(`${form.name} saved`)
  }

  const deleteSavedForm = (form: FormTemplate) => {
    if (!window.confirm(`Delete the set “${form.name}”? This will not delete any vault fields.`))
      return
    setSavedForms((current) => current.filter((item) => item.id !== form.id))
    notify(`${form.name} deleted`)
  }

  const clearPickedFields = () => {
    setReviewing(false)
    setSelectedFields([])
  }

  const openCardEditor = (wallet?: Wallet) => {
    setDraft(undefined)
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
      await persistVaultData(vaultData, vault, vaultSession)
      vaultSession.lock()
      try {
        globalThis.sessionStorage?.removeItem(`pocket-folio-session:${vault.id}`)
      } catch {
        /* Storage may be unavailable. */
      }
      setVaultSession(null)
      setQuery('')
      setCategory('All')
      setReviewing(false)
      setCardAction(null)
      setEditingForm(null)
      setEditingField(null)
      setRecent([])
      setFocusId(undefined)
      window.clearTimeout(clipboardTimer.current)
      setStorageReady(false)
      loadProfiles()
      setDraft(undefined)
      setFormId(undefined)
      setEditingCardId(null)
      setSelectedFields([])
      setSelectedWalletId(null)
      setSelectedSubcardId(null)
      setProfilePage(null)
      setScreen('Home')
      setNotice('')
    } catch (error) {
      console.error('Pocket Folio could not save before locking the vault.', error)
      setVaultError(
        'The vault could not be locked because the latest changes could not be saved. It remains open.',
      )
    } finally {
      lockInProgressRef.current = false
    }
  }, [vaultSession, vault, vaultData, loadProfiles, persistVaultData])

  useEffect(() => {
    if (!vaultSession || !storageReady) return
    if (autoLockMinutes === 0) return
    const inactivityMs = autoLockMinutes * 60 * 1000
    let timeoutId: number | undefined
    const clearTimer = () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
      timeoutId = undefined
    }
    const checkAndSchedule = () => {
      clearTimer()
      const remaining = inactivityMs - (Date.now() - lastActivityRef.current)
      if (remaining <= 0) {
        void lockVault()
        return
      }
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
    const activityEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'mousemove',
    ]
    activityEvents.forEach((eventName) =>
      window.addEventListener(eventName, recordActivity, { passive: true }),
    )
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
    loadProfiles(data)
    resetProfileScreen()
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

  const openSearch = () => {
    setSearchReturnScreen(screen)
    setQuery('')
    setCategory('All')
    setProfilePage(null)
    setScreen('Search')
  }
  const closeSearch = () => setScreen(searchReturnScreen)

  const openProfile = (page: 'profile' | 'settings') => {
    setSelectedWalletId(null)
    setProfilePage(page)
  }

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [screen, profilePage, selectedWalletId, selectedSubcardId, reviewing])
  const editingWallet = editingCardId
    ? cards.find((wallet) => wallet.id === editingCardId)
    : undefined
  const walletHome = profileName && !reviewing && !profilePage && screen === 'Home'

  useEffect(() => {
    function changeVisibility() {
      const hidden = document.visibilityState === 'hidden'
      document.documentElement.classList.toggle('vault-covered', hidden && preferences.shield)
      if (hidden && preferences.lockOnExit && vaultSession) void lockVault()
    }
    document.addEventListener('visibilitychange', changeVisibility)
    return () => {
      document.removeEventListener('visibilitychange', changeVisibility)
      document.documentElement.classList.remove('vault-covered')
    }
  }, [preferences.shield, preferences.lockOnExit, vaultSession, lockVault])
  const appearance = {
    'data-theme': mobileTheme,
    'data-layout': preferences.layout,
    'data-motion': preferences.reduceMotion ? 'reduced' : 'normal',
    'data-text': preferences.largeText ? 'large' : 'normal',
    style: palette,
  }
  if (!vaultSession || !storageReady) {
    return (
      <div className="mobile-experience vault-locked" {...appearance}>
        <div className="mobile-shell">
          <VaultAccess onUnlocked={handleVaultUnlocked} />
          {vaultError && (
            <p className="vault-access-error" role="alert">
              {vaultError}
            </p>
          )}
        </div>
      </div>
    )
  }

  function resetProfileScreen() {
    setRecent([])
    setQuery('')
    setCategory('All')
    setSelectedFields([])
    setFormId(undefined)
    setEditingForm(null)
    setDraft(undefined)
    setNotice('')
    setUndoId(undefined)
    setCardAction(null)
    setReviewing(false)
    setFromProfile(false)
    setSettingsOrigin(false)
    goHome()
  }
  const renderScreen = () => {
    if (!profileName || screen === 'AddProfile')
      return (
        <MobileWelcome
          existing={!profileName && !!(allCards.length || savedForms.length)}
          otherNames={[active, ...others].map((p) => p.profileName)}
          onCancel={profileName ? () => setScreen('Profiles') : undefined}
          onContinue={(name, selection) => {
            createProfile(name, selection)
            resetProfileScreen()
          }}
        />
      )
    if (screen === 'Profiles')
      return (
        <Profiles
          active={active}
          others={others}
          onBack={() => {
            setScreen('Home')
            setProfilePage('settings')
          }}
          onAdd={() => setScreen('AddProfile')}
          onSelect={(profile) => {
            switchProfile(profile)
            resetProfileScreen()
          }}
        />
      )
    if (screen === 'Templates')
      return (
        <TemplateLibrary
          onBack={() => setScreen(cardEditorReturnScreen)}
          onPick={(item) => {
            setDraft(createCard(item, profileName))
            setScreen('CardEditor')
          }}
        />
      )
    if (reviewing)
      return (
        <ReviewAnswers
          fields={pickedFields}
          onBack={() => setReviewing(false)}
          onClear={clearPickedFields}
          onRemove={(field) => {
            toggleField(field)
            if (pickedFields.length <= 1) setReviewing(false)
          }}
          onCopy={copyFields}
        />
      )
    if (profilePage === 'settings')
      return (
        <MobileSettings
          profileName={profileName}
          onProfiles={() => {
            setProfilePage(null)
            setScreen('Profiles')
          }}
          cards={cards}
          onBack={() => setProfilePage(null)}
          preferences={preferences}
          updatePreferences={updatePreferences}
          expiryCount={expiryAlerts.length}
          onExpiry={openExpiry}
          onScan={openScan}
          onBin={() => {
            setProfilePage(null)
            setScreen('Bin')
          }}
          fields={allFields}
          categories={categories}
          onCategoriesChange={(next) => {
            const removed = categories.filter((item) => !next.includes(item))
            const added = next.filter((item) => !categories.includes(item))
            setCategories(next)
            setCards((current) =>
              current.map((wallet) =>
                removed.length === 1 && added.length === 1 && wallet.category === removed[0]
                  ? { ...wallet, category: added[0] }
                  : next.includes(wallet.category ?? '')
                    ? wallet
                    : { ...wallet, category: 'Personal' },
              ),
            )
          }}
          session={vaultSession}
          autoLockMinutes={autoLockMinutes}
          onAutoLockMinutesChange={changeAutoLockMinutes}
          onRestore={restoreBackupIntoApp}
          onLock={lockVault}
          showInstallOption={!isStandalone}
          onInstall={handleInstall}
          theme={preference}
          onThemeChange={changeTheme}
        />
      )
    if (profilePage === 'profile')
      return (
        <MobileProfile
          cards={cards}
          profileName={profileName}
          onBack={() => setProfilePage(null)}
          onOpen={openWallet}
          compact={compact}
          autoHide={preferences.conceal}
          selectedFields={selectedFields}
          selectedCount={pickedFields.length}
          onToggle={toggleField}
          onCopy={() => setReviewing(true)}
          onClear={clearPickedFields}
        />
      )
    if (screen === 'Search')
      return (
        <MobileSearch
          cards={cards}
          onOpen={openWallet}
          onClose={closeSearch}
          recent={recent}
          query={query}
          onQuery={setQuery}
          category={category}
          onCategory={setCategory}
          compact={compact}
        />
      )
    if (screen === 'WalletDetail' && selectedWallet)
      return (
        <MobileWalletDetail
          key={selectedWallet.id}
          compact={compact}
          focusId={focusId}
          autoHide={preferences.conceal}
          onScan={openScan}
          onAllDetails={() => setProfilePage('profile')}
          onFavourite={(field) => {
            void saveAnswer(selectedWallet, { ...field, favourite: !field.favourite })
            notify(
              field.favourite ? 'Removed from favourites' : 'Added to All details → Favourites',
            )
          }}
          onCopyField={(field) => {
            if (field.sensitive || field.type === 'password') {
              setSelectedFields([field.id])
              setReviewing(true)
            } else void copyFields([field])
          }}
          wallet={selectedWallet}
          selectedFields={selectedFields}
          selectedCount={pickedFields.length}
          onToggle={toggleField}
          onBack={returnFromDetail}
          onCopy={() => setReviewing(true)}
          onClear={clearPickedFields}
          onEditCard={() => openCardEditor(selectedWallet)}
          onEditField={openFieldEditor}
          onMoveField={moveField}
          onAddField={() => openFieldEditor()}
          onDeleteField={deleteField}
          onDeleteCard={() => setCardAction({ type: 'remove', card: selectedWallet })}
          canDeleteCard={
            !selectedSubcardId && !['id', 'pay', 'pf', 'work'].includes(selectedWallet.id)
          }
          canDeleteFields={selectedWalletId !== 'work'}
          onAddAttachment={addAttachment}
          onDeleteAttachment={deleteAttachment}
          onViewEmploymentHistory={openEmploymentHistory}
          isSubcard={Boolean(selectedSubcardId)}
          subcards={selectedSubcardId ? [] : (parentWallet?.subcards ?? [])}
          onAddSubcard={addSubcard}
          onOpenSubcard={(child) => setSelectedSubcardId(child.id)}
        />
      )
    if (screen === 'EmploymentHistory')
      return (
        <MobileEmploymentHistory
          records={selectedWallet?.employmentHistory ?? employmentWallet?.employmentHistory ?? []}
          onBack={() => {
            setSelectedWalletId('work')
            setScreen('WalletDetail')
          }}
          onAdd={addEmploymentRecord}
        />
      )
    if (screen === 'CardEditor')
      return (
        <MobileCardEditor
          compact={compact}
          wallet={editingWallet}
          draft={draft}
          owner={profileName}
          categories={categories}
          onSave={saveCard}
          onCancel={() => {
            setScreen(editingCardId ? 'WalletDetail' : draft ? 'Templates' : cardEditorReturnScreen)
            setDraft(undefined)
            setEditingCardId(null)
          }}
        />
      )
    if (screen === 'FieldEditor')
      return (
        <MobileFieldEditor
          cards={cards}
          field={editingField ?? undefined}
          onSave={saveField}
          onCancel={() => setScreen('WalletDetail')}
        />
      )
    if (screen === 'AllCards')
      return (
        <MobileAllCards
          compact={compact}
          onDelete={(card) => setCardAction({ type: 'remove', card })}
          onBack={goHome}
          cards={cards}
          onOpen={openWallet}
          onAdd={() => setCardAction({ type: 'add' })}
          onReorder={reorderCards}
          onTogglePin={togglePinnedCard}
          onDuplicate={duplicateCard}
          onArchive={archiveCard}
          onRestore={restoreCard}
        />
      )
    if (screen === 'Forms')
      return (
        <MobileForms
          cards={cards}
          initialForm={editingForm ?? undefined}
          onNotify={notify}
          onSave={saveForm}
          onBack={() => {
            setEditingForm(null)
            if (creatingSet) openForms()
            else goHome()
          }}
        />
      )
    if (screen === 'SmartForms')
      return (
        <SmartForms
          forms={savedForms}
          fields={allFields}
          cards={cards}
          onUse={markUsed}
          onChange={setSavedForms}
          initialId={formId}
          onClose={goHome}
          onEdit={(form) => {
            setCreatingSet(true)
            setEditingForm(form ?? null)
            setScreen('Forms')
          }}
          onDelete={deleteSavedForm}
          onCopy={copyFields}
          onSaveAnswer={async (answer, file) => {
            const owner = cards
              .flatMap((card) => [card, ...(card.subcards ?? [])])
              .find((card) => card.fields.some((f) => f.id === answer.id))
            if (!owner) throw Error('Missing destination')
            await saveAnswer(owner, answer, file)
          }}
        />
      )
    if (screen === 'Expiry')
      return (
        <DocumentExpiry
          cards={cards}
          days={preferences.expiryDays}
          onDays={(expiryDays) => updatePreferences({ expiryDays })}
          onScan={openScan}
          onOpen={openWallet}
          onBack={returnToSettings}
        />
      )
    if (screen === 'Scan')
      return (
        <DocumentScan
          cards={cards}
          initial={selectedWallet}
          onBack={() => {
            setScreen(scanOrigin)
            if (settingsOrigin && scanOrigin === 'Home') setProfilePage('settings')
          }}
          onSave={async (target, field, file) => {
            await saveAnswer(target, field, file)
            const parent = cards.find((card) =>
              card.subcards?.some((child) => child.id === target.id),
            )
            openWallet(parent ?? target, target, field)
            setDetailOrigin('Home')
          }}
        />
      )
    if (screen === 'Bin')
      return (
        <RecycleBin
          cards={allCards.filter((card) => card.deletedAt)}
          now={today}
          onBack={() => {
            setScreen('Home')
            setProfilePage('settings')
          }}
          onRestore={restoreCard}
        />
      )
    return (
      <MobileWalletHome
        compact={compact}
        cards={cards}
        expiryCount={expiryAlerts.length}
        onExpiry={openExpiry}
        selectedCount={pickedFields.length}
        onOpen={openWallet}
        sets={homeSets(savedForms)}
        onGrabSet={openForms}
        onForms={() => openForms()}
        onNewForm={() => {
          setCreatingSet(false)
          setEditingForm(null)
          setScreen('Forms')
        }}
        onShowAllCards={() => setScreen('AllCards')}
        onAddCard={() => setCardAction({ type: 'add' })}
        onReview={() => setReviewing(true)}
        onClear={clearPickedFields}
      />
    )
  }
  return (
    <>
      <div
        className={profileName ? 'mobile-experience' : 'mobile-experience onboarding'}
        {...appearance}
        onClick={(event) => {
          if (preferences.haptics && (event.target as Element).closest('button'))
            navigator.vibrate?.(8)
        }}
      >
        <div
          className={`mobile-shell${profilePage ? ' profile-mode' : walletHome ? ' folio-shell' : ''}`}
        >
          {walletHome && (
            <WalletHomeHeader
              userName={profileName}
              onProfile={() => openProfile('profile')}
              onSearch={openSearch}
              onSettings={() => openProfile('settings')}
            />
          )}
          {walletHome && !compact && expiryAlerts.length > 0 && (
            <button className="expiry-reminder-banner" onClick={openExpiry}>
              {expiryAlerts.length} document {expiryAlerts.length === 1 ? 'alert' : 'alerts'} · View
              expiry dates
            </button>
          )}
          {walletHome && backupDue && (
            <button className="expiry-reminder-banner" onClick={() => openProfile('settings')}>
              Backup due · Settings → Data
            </button>
          )}
          {renderScreen()}
          {cardAction && (
            <CardActionSheet
              action={cardAction}
              onClose={() => setCardAction(null)}
              onTemplate={() => {
                setEditingCardId(null)
                setCardEditorReturnScreen(screen)
                setScreen('Templates')
              }}
              onCreate={() => openCardEditor()}
              onScan={openScan}
              onRemove={deleteCard}
            />
          )}

          {notice && (
            <div className="mobile-toast" role="status">
              <Check size={16} />
              {notice}
              {undoId && (
                <button
                  onClick={() => {
                    const item = allCards.find((card) => card.id === undoId)
                    if (item) restoreCard(item)
                  }}
                >
                  Undo
                </button>
              )}
            </div>
          )}
          {vaultError && (
            <div className="mobile-toast mobile-toast-error" role="alert">
              {vaultError}
            </div>
          )}
        </div>
      </div>
      {profileName && renderDesktop?.({ cards, profileName })}
    </>
  )
}
