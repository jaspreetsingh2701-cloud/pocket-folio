import { createList } from './listItems'
import { cleanName, profileNameError } from './fieldLimits'
import { useCallback, useMemo, useState } from 'react'
import type { MobileAppData } from './mobileDatabase'
import type { FormTemplate, Wallet, WalletAttachment, ScheduleItem } from './mobileData'
import { createCard, type CardTemplate } from './cardTemplates'
import { initialSets } from './walletSets'
import { makeId } from './walletRecords'
import { defaultCategories, packProfiles, unpackProfiles, type Pocket } from './vaultProfiles'

const empty: Pocket = {
  id: 'primary',
  profileName: '',
  wallets: [],
  forms: [],
  categories: defaultCategories,
}

export function usePockets() {
  const [id, setId] = useState(empty.id)
  const [profileName, setProfileName] = useState('')
  const [allCards, setCards] = useState<Wallet[]>([])
  const [savedForms, setSavedForms] = useState<FormTemplate[]>([])
  const [categories, setCategories] = useState(defaultCategories)
  const [others, setOthers] = useState<Pocket[]>([])
  const [schedule, setSchedule] = useState<ScheduleItem[]>([])
  const active = useMemo(
    () => ({ id, profileName, wallets: allCards, forms: savedForms, categories, schedule }),
    [id, profileName, allCards, savedForms, categories, schedule],
  )
  // Identify a snapshot without retaining its decrypted contents after the vault locks.
  const { data, revision } = useMemo(
    () => ({ data: packProfiles(active, others), revision: Symbol() }),
    [active, others],
  )

  const select = useCallback((pocket: Pocket, remaining: Pocket[]) => {
    setId(pocket.id)
    setProfileName(pocket.profileName)
    setCards(pocket.wallets)
    setSchedule(pocket.schedule ?? [])
    setSavedForms(pocket.forms)
    setCategories(pocket.categories)
    setOthers(remaining)
  }, [])
  const loadProfiles = useCallback(
    (source?: MobileAppData) => {
      if (!source) return select(empty, [])
      const [current, ...remaining] = unpackProfiles(source)
      select(current, remaining)
    },
    [select],
  )

  function createProfile(name: string, selection: CardTemplate[], grocery = false) {
    if (
      profileNameError(
        name,
        [active, ...others].map((p) => p.profileName),
      )
    )
      return
    if (!profileName && (allCards.length || savedForms.length)) {
      setProfileName(name)
      return
    }
    const wallets = selection.map((item) => createCard(item, name))
    if (grocery) wallets.push({ ...createList(name, wallets), title: 'Grocery list' })
    select(
      {
        id: profileName ? makeId() : id,
        profileName: name,
        wallets,
        forms: initialSets(wallets),
        categories: defaultCategories,
      },
      profileName ? [active, ...others] : others,
    )
  }
  function switchProfile(next: Pocket) {
    if (next.id !== id) select(next, [active, ...others.filter((item) => item.id !== next.id)])
  }
  function renameProfile(id: string, value: string) {
    const profileName = cleanName(value)
    const profiles = [active, ...others]
    if (
      profileNameError(
        profileName,
        profiles.filter((p) => p.id !== id).map((p) => p.profileName),
      )
    )
      return
    const renameOwner = (card: Wallet): Wallet => ({
      ...card,
      owner: profileName,
      subcards: card.subcards?.map(renameOwner),
    })
    const [current, ...remaining] = profiles.map((p) =>
      p.id === id ? { ...p, profileName, wallets: p.wallets.map(renameOwner) } : p,
    )
    select(current, remaining)
  }
  function deleteProfile(id: string) {
    const [current, ...remaining] = [active, ...others].filter((p) => p.id !== id)
    if (current) select(current, remaining)
  }
  function removeAttachment(target: WalletAttachment) {
    function remove(card: Wallet): Wallet {
      return {
        ...card,
        fields: card.fields.map((field) =>
          field.attachments?.includes(target)
            ? { ...field, attachments: field.attachments.filter((file) => file !== target) }
            : field,
        ),
        subcards: card.subcards?.map(remove),
      }
    }
    setCards((current) => current.map(remove))
    setOthers((current) =>
      current.map((pocket) => ({ ...pocket, wallets: pocket.wallets.map(remove) })),
    )
  }
  return {
    removeAttachment,
    active,
    others,
    data,
    revision,
    loadProfiles,
    createProfile,
    switchProfile,
    renameProfile,
    deleteProfile,
    setCards,
    setSavedForms,
    setSchedule,
    setCategories,
  }
}
