import {
  type ReactNode,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Workspace, WorkspaceIntro } from '../desktop/Workspace'
import type { SettingsPage } from './MobileSettings'
import { useWideLayout } from '../desktop/useWideLayout'
import { isAndroidApp } from './androidBiometrics'
import { ConfirmationContext, useConfirmationHost } from './useConfirmation'
import { ConfirmationSheet } from './ConfirmationSheet'
import { SaveWarning } from './SaveWarning'
import { VaultConflict } from './VaultConflict'
import { useVaultChanges } from './useVaultChanges'
import { storageIssue } from './storagePolicy'
import {
  invalidateReplacedSessions,
  loadRestoredData,
  notifyVaultChange,
  resetVault,
} from './resetVault'
import { decryptJson, encryptJson, type EncryptedRecord } from '../../security/crypto'
import { serializeVaultSession } from '../../security/vaultLifecycle'
import type { VaultDescriptor, VaultSession } from '../../security/vaultLifecycle'
import { VaultAccess } from './VaultAccess'
import {
  isInstalledWebApp,
  lockIntervals,
  readAutoLockMinutes,
  recordTabActivity,
  saveAutoLockMinutes,
} from './sessionTimeout'
import { SmartForms, ReviewAnswers } from './SmartForms'
import { DocumentExpiry } from './DocumentExpiry'
import { isDue, eventEnd } from './schedule'
import { DocumentScan } from './DocumentScan'
import { readLastBackup } from './backupReminder'
import { useAnswerCopy } from './useAnswerCopy'
import { activeCards, changePin, documentDates, isPrivate } from './walletDisplay'
import { Check } from 'lucide-react'
import { usePockets } from './usePockets'
import { Profiles } from './Profiles'
import { TemplateLibrary } from './TemplateLibrary'
import { createCard, employmentTemplate, upgradeTemplate } from './cardTemplates'
import { timelineNote, checkTimelineChange, moveDetailRow, detailRows } from './timeline'
import { homeSets } from './walletSets'
import {
  makeId,
  normalizeWallets,
  keepRecoverableCards,
  relatedCard,
  type RelatedCardMode,
} from './walletRecords'
import { CardActionSheet, RecycleBin, type CardAction } from './CardActions'
import { createList, updateListItems } from './listItems'
import {
  moveDetail,
  recoverCard,
  recycleRelated,
  restoreField,
  restoreOrder,
  updateCard,
} from './cardChanges'
import { FileHistoryContext } from './fileHistory'
import type { ProfileFilters } from './MobileProfile'
import { useWalletPreferences, useWalletTheme } from './useWalletTheme'
import { MobileAllCards } from './MobileAllCards'
import { MobileCardEditor } from './MobileCardEditor'
import { MobileEmploymentHistory } from './MobileEmploymentHistory'
import { QuickSave } from './QuickSave'
import type { DetailInput } from './quickDetails'
import { MobileFieldEditor } from './MobileFieldEditor'
import { MobileForms } from './MobileForms'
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
  VaultConflictError,
  vaultRevision,
} from './mobileDatabase'

async function rememberBrowserSession(session: VaultSession, activityTime = Date.now()) {
  if (isAndroidApp || isInstalledWebApp()) return
  try {
    const serializedKey = await serializeVaultSession(session)
    if (session.isUnlocked) {
      recordTabActivity(session.vaultId, activityTime)
      globalThis.sessionStorage?.setItem(`pocket-folio-session:${session.vaultId}`, serializedKey)
    }
  } catch {
    // Storage may be unavailable. Password unlock remains available on refresh.
  }
}

const QuickList = lazy(() => import('./QuickList'))
const MobileSettings = lazy(() =>
  import('./MobileSettings').then((m) => ({ default: m.MobileSettings })),
)

const MobileProfile = lazy(() =>
  import('./MobileProfile').then((module) => ({
    default: module.MobileProfile,
  })),
)

const Schedule = lazy(() =>
  import('./MobileSchedule').then((module) => ({ default: module.Schedule })),
)

type NoticeAction = { kind: 'revert'; run: () => void } | { kind: 'undo' | 'view'; cardId: string }

type Screen =
  | 'Home'
  | 'Profiles'
  | 'AddProfile'
  | 'Templates'
  | 'SmartForms'
  | 'Expiry'
  | 'Schedule'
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
  if (!file.size) throw Error('This file is empty.')
  if (file.size > 20 * 1024 * 1024) throw Error('Each file must be 20 MB or smaller.')
  const image = file.type.startsWith('image/') && file.type !== 'image/svg+xml'
  if (!image && file.type !== 'application/pdf')
    throw Error('Choose a PDF or supported image (excluding SVG).')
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
export function MobileExperience() {
  const wide = useWideLayout()
  const {
    active,
    others,
    data: vaultData,
    revision,
    removeAttachment,
    loadProfiles,
    createProfile,
    switchProfile,
    setCards,
    setSavedForms,
    setCategories,
    setSchedule,
  } = usePockets()
  const { profileName, wallets: allCards, forms: savedForms, categories } = active
  const [draft, setDraft] = useState<Wallet>()
  const { theme: mobileTheme, preference, changeTheme } = useWalletTheme()
  const [storageReady, setStorageReady] = useState(false)
  const [vault, setVault] = useState<VaultDescriptor | null>(null)
  const [vaultSession, setVaultSession] = useState<VaultSession | null>(null)
  const { ask, request, finish } = useConfirmationHost(Boolean(vaultSession))
  const [retry, setRetry] = useState(0)
  const [saveError, setSaveError] = useState('')
  const [savedRevision, setSavedRevision] = useState<symbol>()
  const unsavedDraft = useRef<{ record: EncryptedRecord; base: string | null } | null>(null)
  const initialSnapshot = useRef<VaultSession | null>(null)
  const [conflict, setConflict] = useState(false)
  const [vaultError, setVaultError] = useState('')
  const [screen, setScreen] = useState<Screen>('Home')
  const cards = useMemo(() => allCards.filter((card) => !card.deletedAt), [allCards])
  const [cardAction, setCardAction] = useState<CardAction | null>(null)
  const { preferences, updatePreferences, palette } = useWalletPreferences(mobileTheme)
  const compact = wide || preferences.layout === 'compact'
  const [recentFiles, setRecentFiles] = useState<string[]>([])
  const rememberFile = useCallback(
    (id: string) =>
      setRecentFiles((current) =>
        current[0] === id ? current : [id, ...current.filter((entry) => entry !== id)].slice(0, 5),
      ),
    [],
  )
  const [filters, setFilters] = useState<ProfileFilters>({
    query: '',
    open: [],
    favourites: false,
  })
  const previousScroll = useRef(0)
  const returnScroll = useRef<number | undefined>(undefined)
  const [searchRecent, setSearchRecent] = useState<string[]>([])
  const [recent, setRecent] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [focusId, setFocusId] = useState<string>()
  const [formId, setFormId] = useState<string>()
  const [reviewing, setReviewing] = useState(false)
  const [scheduleOrigin, setScheduleOrigin] = useState<{ itemId?: string }>()
  const [noticeAction, setNoticeAction] = useState<NoticeAction>()
  const [detailOrigin, setDetailOrigin] = useState<Screen>('Home')
  const [fromProfile, setFromProfile] = useState(false)
  const [scanOrigin, setScanOrigin] = useState<Screen>('Home')
  const [settingsOrigin, setSettingsOrigin] = useState(false)
  const [creatingSet, setCreatingSet] = useState(false)
  const noticeTimer = useRef<number>(undefined)
  const reviewScroll = useRef(0)
  const [editingForm, setEditingForm] = useState<FormTemplate | null>(null)
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null)
  const [selectedSubcardId, setSelectedSubcardId] = useState<string | null>(null)
  const [selectedFields, setSelectedFields] = useState<string[]>([])
  const [profilePage, setProfileRoute] = useState<
    'profile' | 'overview' | 'settings' | 'recovery' | null
  >(null)
  const [settingsPage, setSettingsPage] = useState<SettingsPage | null>(null)
  const setProfilePage = useCallback(
    (next: typeof profilePage, section: SettingsPage | null = null) => {
      setSettingsPage(next === 'recovery' ? 'Security' : section)
      setProfileRoute(next)
    },
    [],
  )
  const inSettings = profilePage === 'settings' || profilePage === 'recovery'
  const [searchReturnScreen, setSearchReturnScreen] = useState<Screen>('Home')
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [cardEditorReturnScreen, setCardEditorReturnScreen] = useState<Screen>('Home')
  const [editingField, setEditingField] = useState<WalletField | null>(null)
  const [notice, setNotice] = useState('')
  const [autoLockMinutes, setAutoLockMinutes] = useState(readAutoLockMinutes)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(isInstalledWebApp)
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
          if (session.vaultId !== descriptor.id) throw Error('Vault changed')
          await saveEncryptedAppData(data, session)
          notifyVaultChange()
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
        ...detailRows(wallet.fields).flat(),
        ...(wallet.subcards ?? []).flatMap((child) => detailRows(child.fields).flat()),
      ]),
    [cards],
  )
  const expiryAlerts = preferences.expiryDays
    ? documentDates(cards).filter((item) => item.days <= preferences.expiryDays)
    : []
  const [today, setToday] = useState(() => Date.now())
  const dueCount = active.schedule.filter((event) => isDue(event, today)).length
  const openSchedule = (fromCard: boolean, itemId?: string) => {
    setToday(Date.now())
    setScheduleOrigin(fromCard ? { itemId } : undefined)
    setScreen('Schedule')
  }
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now()
      setToday(now)
      setCards((current) => keepRecoverableCards(current, now))
    }, 60000)
    const refresh = () => setToday(Date.now())
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [setCards])
  const backupDate = vault && (readLastBackup(vault.id) ?? vault.createdAt)
  const backupDue =
    backupDate &&
    preferences.backupDays > 0 &&
    today - Date.parse(backupDate) >= preferences.backupDays * 86400000
  const { copyFields, copiedFields, copyError, clearFeedback, resetClipboard } = useAnswerCopy(
    preferences.clipboardSeconds,
  )
  const pickedFields = allFields.filter(
    (field) => field.value.trim() && selectedFields.includes(field.id),
  )
  const employmentWallet = cards.find((wallet) => wallet.id === 'work')

  const handleVaultUnlocked = useCallback(
    async (
      descriptor: VaultDescriptor,
      session: VaultSession,
      isNewVault: boolean,
      lastActivity?: number,
      previousDescriptor?: VaultDescriptor,
    ) => {
      setStorageReady(false)
      setVaultError('')
      try {
        let data: MobileAppData
        if (isNewVault) {
          data = await loadAppData({
            storage: getLocalStorage(),
            defaultWallets: [],
          })
          await saveEncryptedAppData(data, session, descriptor)
          await clearLegacyAppData(getLocalStorage())
        } else {
          const draft =
            unsavedDraft.current?.record.vaultId === descriptor.id ? unsavedDraft.current : null
          data = await loadEncryptedAppData(session, previousDescriptor ?? descriptor, draft?.base)
          if (previousDescriptor) {
            await saveVaultDescriptor(descriptor, session)
            invalidateReplacedSessions()
          }
          if (draft) data = await decryptJson<MobileAppData>(draft.record, session.getDataKey())
          else initialSnapshot.current = session
        }
        loadProfiles(data)
        unsavedDraft.current = null
        // Refreshing the page must not extend the inactivity window.
        lastActivityRef.current = lastActivity ?? Date.now()
        setVault(descriptor)
        setVaultSession(session)
        await rememberBrowserSession(session, lastActivityRef.current)
        setStorageReady(true)
        return true
      } catch (error) {
        session.lock()
        console.error('Pocket Vault could not unlock encrypted local data.')
        setVaultError(
          error instanceof VaultConflictError
            ? 'This vault changed in another tab. Reload to unlock the latest version.'
            : (storageIssue(error) ??
                'The vault could not be opened. Your existing data has not been removed.'),
        )
        setStorageReady(false)
        return false
      }
    },
    [loadProfiles],
  )

  useEffect(() => {
    if (!storageReady || !vaultSession || !vault) return
    // Opening another tab is a read. Only user edits and recovered drafts need a write.
    if (initialSnapshot.current === vaultSession) {
      initialSnapshot.current = null
      setSavedRevision(revision)
      return
    }
    let current = true
    persistVaultData(vaultData, vault, vaultSession)
      .then(() => {
        if (current) {
          setSavedRevision(revision)
          setSaveError('')
          setVaultError('')
        }
      })
      .catch((error: unknown) => {
        if (!current) return
        if (error instanceof VaultConflictError) {
          setConflict(true)
          setSaveError('')
          return
        }
        console.error('Pocket Vault could not persist encrypted data.')
        setSaveError(storageIssue(error) ?? 'Unable to save securely')
        setNotice('')
      })
    return () => {
      current = false
    }
  }, [vaultData, revision, storageReady, vault, vaultSession, persistVaultData, retry])

  const changeAutoLockMinutes = (minutes: number) => {
    if (!lockIntervals.includes(minutes)) return
    setAutoLockMinutes(minutes)
    saveAutoLockMinutes(minutes)
    lastActivityRef.current = Date.now()
  }

  const handleInstall = async () => {
    if (installPrompt) {
      setInstallPrompt(null)
      try {
        await installPrompt.prompt()
        await installPrompt.userChoice
      } catch {
        notify(
          'Installation unavailable. Try Install app or Add to Home Screen in your browser menu.',
        )
      }
      return
    }
    notify('Open your browser menu or Share and choose Install app or Add to Home Screen.')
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

  const notify = (message: string, action?: NoticeAction) => {
    window.clearTimeout(noticeTimer.current)
    setNoticeAction(action)
    setNotice(message)
    noticeTimer.current = window.setTimeout(
      () => {
        setNotice('')
        setNoticeAction(undefined)
      },
      action ? 6000 : 2500,
    )
  }

  const toggleField = (field: WalletField) => {
    clearFeedback()
    setSelectedFields((current) =>
      current.includes(field.id) ? current.filter((id) => id !== field.id) : [...current, field.id],
    )
  }

  function reviewSelection() {
    reviewScroll.current = window.scrollY
    setReviewing(true)
  }

  function closeReview() {
    returnScroll.current = reviewScroll.current
    setReviewing(false)
  }

  async function copySelection(fields: WalletField[], labels = false) {
    if (await copyFields(fields, labels)) clearPickedFields()
  }

  const quickCopy = pickedFields.some(isPrivate)
    ? undefined
    : () => void copySelection(pickedFields)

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
  function createQuickList() {
    const list = createList(profileName, cards)
    setCards((current) => [...current, list])
    openWallet(list)
  }

  function openWallet(wallet: Wallet, section?: Wallet, field?: WalletField) {
    if (screen !== 'WalletDetail' || profilePage === 'profile')
      previousScroll.current = window.scrollY
    setSelectedWalletId(wallet.id)
    setSelectedSubcardId(section && section.id !== wallet.id ? section.id : null)
    setFocusId(field?.id)
    setRecent((current) => [wallet.id, ...current.filter((id) => id !== wallet.id)].slice(0, 3))
    if (screen !== 'WalletDetail' || profilePage === 'profile') {
      setFromProfile(profilePage === 'profile')
      setDetailOrigin(screen === 'WalletDetail' ? 'Home' : screen)
    }
    setProfilePage(null)
    setScreen('WalletDetail')
  }
  const openExpiry = () => {
    setSettingsOrigin(inSettings)
    setProfilePage(null)
    setScreen('Expiry')
  }
  const openScan = () => {
    setScanOrigin(screen)
    setSettingsOrigin(inSettings)
    setProfilePage(null)
    setScreen('Scan')
  }
  const returnToSettings = () => {
    if (settingsOrigin) setProfilePage('settings')
    setScreen('Home')
  }

  const goHome = () => {
    setReviewing(false)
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
    returnScroll.current = previousScroll.current
    if (fromProfile) setProfilePage('profile')
    setScreen(detailOrigin)
    setFocusId(undefined)
    setSelectedWalletId(null)
  }

  const addSubcard = (title: string, mode: RelatedCardMode) => {
    if (!parentWallet || selectedSubcardId || !title) return
    const child =
      mode === 'employer'
        ? createCard(employmentTemplate, parentWallet.owner)
        : relatedCard(parentWallet, title, mode)
    if (mode === 'employer') {
      child.title = title
      child.fields = child.fields.map((field) =>
        field.label === 'Company' ? { ...field, value: title } : field,
      )
    }
    setFocusId(undefined)
    setSelectedSubcardId(child.id)
    setCards((current) =>
      current.map((wallet) =>
        wallet.id === parentWallet.id
          ? {
              ...wallet,
              updatedAt: new Date().toISOString(),
              subcards: [...(wallet.subcards ?? []), child],
            }
          : wallet,
      ),
    )
    notify(`${title} added`)
  }

  function reorderCards(next: Wallet[]) {
    setCards((current) => [...next, ...current.filter((card) => card.deletedAt)])
    notify('Card order updated', {
      kind: 'revert',
      run: () => setCards((current) => restoreOrder(current, allCards)),
    })
  }
  function togglePinnedCard(card: Wallet, replace?: string) {
    setCards((current) => changePin(current, card.id, replace))
    notify(card.pinned ? 'Card unpinned' : 'Card pinned', {
      kind: 'revert',
      run: () => setCards((current) => restoreOrder(current, allCards)),
    })
  }
  function changeSets(next: FormTemplate[]) {
    setSavedForms(next)
    notify('Sets updated', {
      kind: 'revert',
      run: () => setSavedForms((current) => restoreOrder(current, savedForms)),
    })
  }
  const archiveCard = async (card: Wallet) => {
    if (
      !(await ask({
        title: `Archive “${card.title}”?`,
        action: 'Archive',
        message: 'This hides the card from Home and Search. You can restore it from All cards.',
      }))
    )
      return
    setCards((current) =>
      current.map((item) =>
        item.id === card.id
          ? {
              ...item,
              archived: true,
              pinned: false,
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    )
    notify(card.title + ' archived', { kind: 'undo', cardId: card.id })
    if (screen === 'WalletDetail') goHome()
  }

  const restoreCard = (card: Wallet) => {
    setCards((current) => recoverCard(current, card))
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
    notify(copy.title + ' created', { kind: 'view', cardId: copy.id })
  }

  const moveField = (field: WalletField, direction: -1 | 1) => {
    if (!selectedWalletId) return
    const reorder = (items: WalletField[]) => moveDetailRow(items, field.id, direction)
    setCards((current) =>
      current.map((wallet) => {
        if (wallet.id !== selectedWalletId) return wallet
        if (selectedSubcardId)
          return {
            ...wallet,
            updatedAt: new Date().toISOString(),
            subcards: (wallet.subcards ?? []).map((child) =>
              child.id === selectedSubcardId
                ? {
                    ...child,
                    updatedAt: new Date().toISOString(),
                    fields: reorder(child.fields),
                  }
                : child,
            ),
          }
        return {
          ...wallet,
          updatedAt: new Date().toISOString(),
          fields: reorder(wallet.fields),
        }
      }),
    )
  }

  const saveCard = (title: string, tone: string, category: string, icon?: string) => {
    if (editingCardId) {
      setCards((current) =>
        current.map((wallet) =>
          wallet.id === editingCardId
            ? {
                ...wallet,
                title,
                tone,
                category,
                icon,
                updatedAt: new Date().toISOString(),
              }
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
        templateName: draft?.templateName,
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
  const deleteAttachment = async (field: WalletField, file: WalletAttachment) => {
    if (
      await ask({
        title: 'Delete attachment?',
        message: `“${file.name}” will be removed from ${field.label}.`,
        action: 'Delete',
        destructive: true,
      })
    ) {
      removeAttachment(file)
      if (selectedWallet)
        notify('Attachment removed', {
          kind: 'revert',
          run: () =>
            setCards((current) =>
              updateCard(current, selectedWallet.id, (card) => ({
                ...card,
                fields: card.fields.map((entry) =>
                  entry.id !== field.id
                    ? entry
                    : {
                        ...entry,
                        attachments: [...(entry.attachments ?? []), file],
                      },
                ),
              })),
            ),
        })
      return true
    }
    return false
  }

  const deleteField = async (field: WalletField) => {
    if (!selectedWalletId || selectedWalletId === 'work') return
    if (selectedWalletId === 'id' && ['full-name', 'email', 'mobile'].includes(field.id)) return
    if (selectedWalletId === 'pay' && ['ctc', 'fixed', 'variable'].includes(field.id)) return
    if (selectedWalletId === 'pf' && field.id === 'uan') return
    const attachmentCount = field.attachments?.length ?? 0
    const message = attachmentCount
      ? `This also deletes ${attachmentCount} attached ${attachmentCount === 1 ? 'file' : 'files'}. You can undo this briefly.`
      : 'This removes the detail from this card.'
    if (
      !(await ask({
        title: `Delete “${field.label}”?`,
        message,
        action: 'Delete',
        destructive: true,
      }))
    )
      return
    removeField(field)
  }

  function removeField(field: WalletField) {
    if (!selectedWallet) return
    const index = selectedWallet.fields.findIndex((item) => item.id === field.id)
    const updatedAt = new Date().toISOString()
    setCards((current) =>
      updateCard(current, selectedWallet.id, (card) => {
        const fields = card.fields.filter((item) => item.id !== field.id)
        return {
          ...(card.list ? updateListItems(card, fields) : { ...card, fields }),
          updatedAt,
        }
      }),
    )
    setSelectedFields((current) => current.filter((id) => id !== field.id))
    const reminders = active.schedule.filter(
      (event) =>
        event.cardId === selectedWallet.id &&
        event.listItemId === field.id &&
        eventEnd(event) > Date.now(),
    )
    if (reminders.length)
      setSchedule((current) => current.filter((event) => !reminders.includes(event)))
    notify(
      reminders.length
        ? 'Item and reminder removed'
        : field.listItem
          ? 'Item removed'
          : field.label + ' deleted',
      {
        kind: 'revert',
        run: () => {
          if (reminders.length) setSchedule((current) => [...current, ...reminders])
          setCards((current) =>
            updateCard(current, selectedWallet.id, (card) => {
              const restored = restoreField(card, field, index)
              if (restored.list && selectedWallet.list?.grouped)
                return { ...restored, list: { ...restored.list, grouped: true } }
              return restored
            }),
          )
        },
      },
    )
  }

  function transferField(field: WalletField, target: Wallet) {
    if (!selectedWallet) return
    const updatedAt = new Date().toISOString()
    setCards((current) => moveDetail(current, selectedWallet.id, target.id, field, updatedAt))
    notify('Moved to ' + target.title)
  }

  function deleteCard(card: Wallet) {
    if (['id', 'pay', 'pf', 'work'].includes(card.id)) return
    const deletedAt = new Date().toISOString()
    if (parentWallet?.subcards?.some((child) => child.id === card.id)) {
      setCards((current) => recycleRelated(current, parentWallet.id, card.id, deletedAt))
      setSelectedFields((current) => current.filter((id) => !card.fields.some((f) => f.id === id)))
      setSelectedSubcardId(null)
      notify('Related card moved to recycle bin', {
        kind: 'undo',
        cardId: card.id,
      })
      return
    }
    setCards((current) =>
      current.map((item) => (item.id === card.id ? { ...item, deletedAt, pinned: false } : item)),
    )
    setSelectedFields([])
    if (screen === 'WalletDetail') goHome()
    notify('Moved to recycle bin', { kind: 'undo', cardId: card.id })
  }
  function saveDetails(details: DetailInput[]) {
    if (!selectedWallet || !details.length) return
    const updatedAt = new Date().toISOString()
    const fields = details.map((detail) => ({
      ...detail,
      id: editingField?.id ?? makeId(),
      updatedAt,
    }))
    setCards((current) =>
      updateCard(current, selectedWallet.id, (card) => ({
        ...card,
        updatedAt,
        fields: editingField
          ? card.fields.map((field) =>
              field.id === editingField.id ? { ...field, ...fields[0] } : field,
            )
          : [...card.fields, ...fields],
      })),
    )
    setFocusId(fields[0].id)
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
      ).map(upgradeTemplate),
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

  const deleteSavedForm = async (form: FormTemplate) => {
    if (
      !(await ask({
        title: `Delete “${form.name}”?`,
        message: 'The set will be deleted. All saved details stay in your vault.',
        action: 'Delete set',
        destructive: true,
      }))
    )
      return
    setSavedForms((current) => current.filter((item) => item.id !== form.id))
    notify(`${form.name} deleted`)
  }

  function clearPickedFields() {
    if (reviewing) closeReview()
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
      if (revision !== savedRevision) {
        try {
          await persistVaultData(vaultData, vault, vaultSession)
        } catch {
          // A full disk must not prevent locking. Keep only an encrypted, tab-local
          // copy until the same vault is unlocked and normal autosave can retry.
          const record = await encryptJson(vaultData, vaultSession.getDataKey(), {
            vaultId: vault.id,
            recordId: 'unsaved-draft',
          })
          unsavedDraft.current = { record, base: vaultRevision(vaultSession) ?? null }
          setVaultError(
            'Changes could not be saved to storage. Unlock to retry before closing or reloading the app.',
          )
        }
      }
      vaultSession.lock()
      try {
        globalThis.sessionStorage?.removeItem(`pocket-folio-session:${vault.id}`)
      } catch {
        /* Storage may be unavailable. */
      }
      setVaultSession(null)
      setConflict(false)
      setSaveError('')
      setQuery('')
      setCategory('All')
      setReviewing(false)
      setCardAction(null)
      setEditingForm(null)
      setEditingField(null)
      setSearchRecent([])
      setRecent([])
      setRecentFiles([])
      setNoticeAction(undefined)
      setFilters({ query: '', open: [], favourites: false })
      setFocusId(undefined)
      resetClipboard()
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
    } catch {
      console.error('Pocket Vault could not save before locking the vault.')
      setVaultError(
        'The vault could not be locked because the latest changes could not be saved. It remains open.',
      )
    } finally {
      lockInProgressRef.current = false
    }
  }, [
    vaultSession,
    vault,
    vaultData,
    revision,
    savedRevision,
    loadProfiles,
    persistVaultData,
    resetClipboard,
    setNoticeAction,
    setEditingCardId,
    setProfilePage,
    setNotice,
  ])

  const updatedElsewhere = useVaultChanges(
    vaultSession,
    revision !== savedRevision ? lockVault : null,
  )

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
    const rememberActivity = () => {
      if (!isAndroidApp && !isInstalledWebApp())
        recordTabActivity(vaultSession.vaultId, lastActivityRef.current)
    }
    const recordActivity = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      // The first input after suspension can arrive before the resume event.
      if (now - lastActivityRef.current < inactivityMs) lastActivityRef.current = now
      checkAndSchedule()
    }
    const handlePageHide = () => {
      clearTimer()
      rememberActivity()
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkAndSchedule()
      else handlePageHide()
    }
    // Android/PWA app switching can resume through page lifecycle or window focus
    // without delivering the visibility event consistently. Re-check elapsed wall time
    // on every resume signal, but do not treat returning to the app as user activity.
    const handleResume = () => {
      if (document.visibilityState === 'visible') checkAndSchedule()
    }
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
    const data = await loadRestoredData(vaultSession, session, () => lockInProgressRef.current)
    if (!data) return
    unsavedDraft.current = null
    initialSnapshot.current = session
    setConflict(false)
    setSaveError('')
    loadProfiles(data)
    resetProfileScreen()
    setVault(descriptor)
    setVaultSession(session)
    await rememberBrowserSession(session)
    setStorageReady(true)
  }

  const openSearch = () => {
    setSearchRecent(recent)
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
    const top = returnScroll.current ?? 0
    returnScroll.current = undefined
    window.scrollTo(0, top)
    // Back navigation can restore the outgoing page's scroll after React commits.
    if (top) {
      const frame = requestAnimationFrame(() => window.scrollTo(0, top))
      return () => cancelAnimationFrame(frame)
    }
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
  if (!vaultSession || !vault || !storageReady) {
    return (
      <div className="mobile-experience vault-locked" {...appearance}>
        <div className={wide ? 'mobile-shell desk-entry' : 'mobile-shell'}>
          {wide && <WorkspaceIntro />}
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
    clearFeedback()
    setSearchRecent([])
    setRecent([])
    setRecentFiles([])
    setFilters({ query: '', open: [], favourites: false })
    setQuery('')
    setCategory('All')
    setSelectedFields([])
    setFormId(undefined)
    setEditingForm(null)
    setDraft(undefined)
    setNotice('')
    setNoticeAction(undefined)
    setCardAction(null)
    setReviewing(false)
    setFromProfile(false)
    setSettingsOrigin(false)
    goHome()
  }
  const storage = {
    data: vaultData,
    onRemove: removeAttachment,
  }
  let content: ReactNode
  if (wide && walletHome) content = null
  else if (!profileName || screen === 'AddProfile')
    content = (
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
  else if (screen === 'Profiles')
    content = (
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
  else if (screen === 'Templates')
    content = (
      <TemplateLibrary
        onBack={() => setScreen(cardEditorReturnScreen)}
        onPick={(item) => {
          setDraft(createCard(item, profileName))
          setScreen('CardEditor')
        }}
      />
    )
  else if (reviewing)
    content = (
      <ReviewAnswers
        fields={pickedFields}
        onBack={closeReview}
        onClear={clearPickedFields}
        onRemove={(field) => {
          toggleField(field)
          if (pickedFields.length <= 1) closeReview()
        }}
        onCopy={copySelection}
      />
    )
  else if (inSettings)
    content = (
      <MobileSettings
        workspace={wide}
        selected={settingsPage}
        onSelect={(next) => setProfilePage('settings', next)}
        recovery={profilePage === 'recovery'}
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
        storage={storage}
        onErase={async (password) => {
          if (lockInProgressRef.current) throw new Error('Please wait for the vault to lock.')
          lockInProgressRef.current = true
          try {
            await resetVault(vaultSession, password, persistQueueRef.current)
          } finally {
            lockInProgressRef.current = false
          }
        }}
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
        showInstallOption={!isStandalone && !isAndroidApp}
        onInstall={handleInstall}
        theme={preference}
        onThemeChange={changeTheme}
      />
    )
  else if (profilePage === 'profile' || profilePage === 'overview') {
    const overview = profilePage === 'overview' ? parentWallet : undefined
    content = (
      <Suspense
        fallback={
          <p className="mobile-content" role="status">
            Opening details…
          </p>
        }
      >
        <MobileProfile
          filters={overview ? undefined : filters}
          onFilters={overview ? undefined : setFilters}
          cards={overview ? [overview] : cards}
          overview={overview}
          profileName={profileName}
          onBack={() => setProfilePage(null)}
          onOpen={
            overview
              ? (parent, section, field) => {
                  setSelectedSubcardId(section && section.id !== parent.id ? section.id : null)
                  setFocusId(field?.id)
                  setProfilePage(null)
                }
              : openWallet
          }
          compact={compact}
          autoHide={preferences.conceal}
          selectedFields={selectedFields}
          selectedCount={pickedFields.length}
          onToggle={toggleField}
          copiedFields={copiedFields}
          onReview={reviewSelection}
          onCopy={quickCopy}
          onClear={clearPickedFields}
        />
      </Suspense>
    )
  } else if (screen === 'Search')
    content = (
      <MobileSearch
        recentFiles={recentFiles}
        cards={cards}
        onOpen={openWallet}
        onClose={closeSearch}
        recent={searchRecent}
        query={query}
        onQuery={setQuery}
        category={category}
        onCategory={setCategory}
        compact={compact}
      />
    )
  else if (screen === 'Schedule')
    content = (
      <Suspense
        fallback={
          <p className="mobile-content" role="status">
            Opening schedule…
          </p>
        }
      >
        <Schedule
          items={active.schedule}
          now={today}
          cards={cards}
          initialCard={scheduleOrigin ? (selectedWallet ?? undefined) : undefined}
          initialItem={selectedWallet?.fields.find((field) => field.id === scheduleOrigin?.itemId)}
          onChange={setSchedule}
          onBack={() => (scheduleOrigin ? setScreen('WalletDetail') : goHome())}
          onOpen={(card, child, field) => {
            setScheduleOrigin(undefined)
            openWallet(card, child, field)
          }}
        />
      </Suspense>
    )
  else if (screen === 'WalletDetail' && selectedWallet?.list)
    content = (
      <QuickList
        reminders={active.schedule.filter(
          (event) =>
            event.cardId === selectedWallet.id && event.listItemId && eventEnd(event) > today,
        )}
        onReminder={(item) => openSchedule(true, item.id)}
        compact={compact}
        card={selectedWallet}
        lists={cards.filter((card) => card.list)}
        focusId={focusId}
        onBack={returnFromDetail}
        onNew={createQuickList}
        onSwitch={openWallet}
        onChange={(next) => {
          const updatedAt = new Date().toISOString()
          setCards((current) => updateCard(current, next.id, () => ({ ...next, updatedAt })))
        }}
        onRemoveItem={removeField}
        onDuplicate={() => duplicateCard(selectedWallet)}
        onArchive={() => archiveCard(selectedWallet)}
        onDelete={() => setCardAction({ type: 'remove', card: selectedWallet })}
      />
    )
  else if (screen === 'WalletDetail' && selectedWallet)
    content = (
      <MobileWalletDetail
        workspace={wide}
        key={selectedWallet.id}
        tapToEdit={preferences.tapToEdit}
        compact={compact}
        focusId={focusId}
        autoHide={preferences.conceal}
        onScan={openScan}
        onSchedule={() => openSchedule(true)}
        onAllDetails={() => setProfilePage('profile')}
        onOverview={parentWallet?.subcards?.length ? () => setProfilePage('overview') : undefined}
        onFavourite={(field) => {
          void saveAnswer(selectedWallet, {
            ...field,
            favourite: !field.favourite,
          })
          notify(field.favourite ? 'Removed from favourites' : 'Added to All details → Favourites')
        }}
        wallet={selectedWallet}
        timelineNote={timelineNote(selectedWallet, cards)}
        onCheckTimeline={(field) => checkTimelineChange(selectedWallet, cards, field)}
        selectedFields={selectedFields}
        selectedCount={pickedFields.length}
        onToggle={toggleField}
        onBack={returnFromDetail}
        copiedFields={copiedFields}
        onReview={reviewSelection}
        onCopy={quickCopy}
        onClear={clearPickedFields}
        onEditCard={() => openCardEditor(selectedWallet)}
        onSaveValue={(field) => void saveAnswer(selectedWallet, field)}
        onDuplicate={() => duplicateCard(selectedWallet)}
        onArchive={() => archiveCard(selectedWallet)}
        onEditField={openFieldEditor}
        onMoveField={moveField}
        destinations={cards
          .filter((card) => !card.archived && !card.list)
          .flatMap((parent) => [parent, ...(parent.subcards ?? [])])
          .filter((card) => card.id !== selectedWallet.id)}
        onTransfer={transferField}
        onUpdate={(changes) => {
          const updatedAt = new Date().toISOString()
          setCards((current) =>
            updateCard(current, selectedWallet.id, (card) => ({
              ...card,
              ...changes,
              updatedAt,
            })),
          )
        }}
        onAddField={() => openFieldEditor()}
        onDeleteField={deleteField}
        onDeleteCard={() => setCardAction({ type: 'remove', card: selectedWallet })}
        canDeleteCard={
          !selectedSubcardId && !['id', 'pay', 'pf', 'work'].includes(selectedWallet.id)
        }
        canDeleteFields={selectedWalletId !== 'work'}
        onAddAttachment={(field, file) => saveAnswer(selectedWallet, field, file)}
        onDeleteAttachment={deleteAttachment}
        onViewEmploymentHistory={openEmploymentHistory}
        isSubcard={Boolean(selectedSubcardId)}
        subcards={selectedSubcardId ? [] : (parentWallet?.subcards ?? [])}
        onAddSubcard={addSubcard}
        onOpenSubcard={(child) => setSelectedSubcardId(child.id)}
      />
    )
  else if (screen === 'EmploymentHistory')
    content = (
      <MobileEmploymentHistory
        records={selectedWallet?.employmentHistory ?? employmentWallet?.employmentHistory ?? []}
        onBack={() => {
          setSelectedWalletId('work')
          setScreen('WalletDetail')
        }}
        onAdd={addEmploymentRecord}
      />
    )
  else if (screen === 'CardEditor')
    content = (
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
  else if (screen === 'FieldEditor' && selectedWallet) {
    const editorProps = {
      cards,
      onSave: saveDetails,
      onCancel: () => setScreen('WalletDetail'),
    }
    content = editingField ? (
      <MobileFieldEditor {...editorProps} siblings={selectedWallet.fields} field={editingField} />
    ) : (
      <QuickSave {...editorProps} wallet={selectedWallet} />
    )
  } else if (screen === 'AllCards')
    content = (
      <MobileAllCards
        haptics={preferences.haptics}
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
  else if (screen === 'Forms')
    content = (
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
  else if (screen === 'SmartForms')
    content = (
      <SmartForms
        forms={savedForms}
        fields={allFields}
        cards={cards}
        onUse={markUsed}
        onChange={changeSets}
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
  else if (screen === 'Expiry')
    content = (
      <DocumentExpiry
        cards={cards}
        days={preferences.expiryDays}
        onDays={(expiryDays) => updatePreferences({ expiryDays })}
        onScan={openScan}
        onOpen={openWallet}
        onBack={returnToSettings}
      />
    )
  else if (screen === 'Scan')
    content = (
      <DocumentScan
        cards={cards.filter((card) => !card.list)}
        initial={selectedWallet}
        onBack={() => {
          setScreen(scanOrigin)
          if (settingsOrigin && scanOrigin === 'Home') {
            setProfilePage('settings', wide ? 'Data' : null)
          }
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
  else if (screen === 'Bin')
    content = (
      <RecycleBin
        cards={allCards.filter((card) => card.deletedAt)}
        now={today}
        onBack={() => {
          setScreen('Home')
          setProfilePage('settings', wide ? 'Data' : null)
        }}
        onRestore={restoreCard}
      />
    )
  else
    content = (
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
        onReview={reviewSelection}
        onClear={clearPickedFields}
      />
    )
  const showWorkspace = wide && Boolean(profileName)
  const workspacePage = reviewing ? 'Review' : (profilePage ?? screen)
  const alerts = (
    <>
      {walletHome && dueCount > 0 && (
        <button className="expiry-reminder-banner" onClick={() => openSchedule(false)}>
          <span role="status">
            {dueCount} {dueCount === 1 ? 'event' : 'events'} due · View schedule
          </span>
        </button>
      )}
      {walletHome && (!compact || wide) && expiryAlerts.length > 0 && (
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
    </>
  )
  return (
    <div
      className={profileName ? 'mobile-experience' : 'mobile-experience onboarding'}
      data-save-state={
        conflict || saveError ? 'error' : savedRevision === revision ? 'saved' : 'saving'
      }
      {...appearance}
      onClick={(event) => {
        if (preferences.haptics && (event.target as Element).closest('button'))
          navigator.vibrate?.(8)
      }}
    >
      <div
        className={`mobile-shell${wide ? (profileName ? ' desk' : ' desk-entry') : profilePage ? ' profile-mode' : walletHome ? ' folio-shell' : ''}`}
      >
        {wide && !profileName && <WorkspaceIntro />}
        {walletHome && !wide && (
          <WalletHomeHeader
            userName={profileName}
            onProfile={() => openProfile('profile')}
            onSearch={openSearch}
            onSchedule={() => openSchedule(false)}
            onSettings={() => openProfile('settings')}
          />
        )}
        {!showWorkspace && alerts}
        <ConfirmationContext.Provider value={ask}>
          <FileHistoryContext.Provider value={rememberFile}>
            <Suspense
              fallback={
                <p className="mobile-content" role="status">
                  Opening…
                </p>
              }
            >
              {showWorkspace ? (
                <Workspace
                  name={profileName}
                  cards={activeCards(cards)}
                  page={workspacePage}
                  selected={workspacePage === 'WalletDetail' ? parentWallet : null}
                  recent={recent}
                  sets={homeSets(savedForms)}
                  upcoming={active.schedule}
                  now={today}
                  alerts={alerts}
                  picked={pickedFields.length}
                  onReview={reviewSelection}
                  onSet={openForms}
                  onOpen={(card, section) => {
                    setReviewing(false)
                    openWallet(card, section)
                    setDetailOrigin('Home')
                    setFromProfile(false)
                  }}
                  onHome={goHome}
                  onAdd={() => setCardAction({ type: 'add' })}
                  onManage={() => {
                    goHome()
                    setScreen('AllCards')
                  }}
                  onSchedule={() => {
                    goHome()
                    openSchedule(false)
                  }}
                  onProfile={() => {
                    goHome()
                    openProfile('profile')
                  }}
                  onProfiles={() => {
                    goHome()
                    setScreen('Profiles')
                  }}
                  onSettings={() => {
                    goHome()
                    openProfile('settings')
                  }}
                  onRecovery={() => {
                    goHome()
                    setProfilePage('recovery')
                  }}
                  onLock={lockVault}
                >
                  {content}
                </Workspace>
              ) : (
                content
              )}
            </Suspense>
          </FileHistoryContext.Provider>
        </ConfirmationContext.Provider>
        {request && <ConfirmationSheet {...request} onDecision={finish} />}
        {cardAction && (
          <CardActionSheet
            action={cardAction}
            onList={createQuickList}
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

        {(conflict || updatedElsewhere) && (
          <VaultConflict
            key={conflict ? 'conflict' : 'update'}
            dirty={conflict || revision !== savedRevision}
            data={vaultData}
            vault={vault}
            session={vaultSession}
          />
        )}
        {saveError && !conflict && (
          <SaveWarning
            issue={saveError}
            storage={storage}
            onRetry={() => setRetry((value) => value + 1)}
          />
        )}
        <span role="status" className="tw:sr-only">
          {copiedFields.length > 0 &&
            `${copiedFields.length} ${copiedFields.length === 1 ? 'detail' : 'details'} copied`}
        </span>
        {copiedFields.length > 0 && (walletHome || screen === 'SmartForms') && !profilePage && (
          <div className="mobile-toast">
            <Check size={16} /> Copied
          </div>
        )}
        {copyError && (
          <div role="alert" className="mobile-toast mobile-toast-error">
            {copyError}
          </div>
        )}
        {notice &&
          !conflict &&
          !updatedElsewhere &&
          !saveError &&
          !copyError &&
          !copiedFields.length && (
            <div className="mobile-toast" role="status">
              <Check size={16} />
              <span className="tw:min-w-0 tw:wrap-anywhere">{notice}</span>
              {noticeAction && (
                <button
                  onClick={() => {
                    setNotice('')
                    setNoticeAction(undefined)
                    if (noticeAction.kind === 'revert') return noticeAction.run()
                    const item = allCards.find((card) => card.id === noticeAction.cardId)
                    if (!item) return
                    if (noticeAction.kind === 'undo') restoreCard(item)
                    else if (!item.deletedAt) openWallet(item)
                  }}
                >
                  {noticeAction.kind === 'view' ? 'View card' : 'Undo'}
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
  )
}
