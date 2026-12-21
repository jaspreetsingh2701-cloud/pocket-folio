import type { MobileAppData, ProfileDirectory } from './mobileDatabase'
import type { FormTemplate, Wallet, ScheduleItem } from './mobileData'
import { keepRecoverableCards, normalizeWallets } from './walletRecords.ts'
import { initialSets } from './walletSets.ts'
import { templateCategories, upgradeTemplate } from './cardTemplates.ts'

export const defaultCategories = [
  ...new Set(['Personal', 'Identity', 'Finance', 'Documents', ...templateCategories]),
]
export interface Pocket {
  id: string
  profileName: string
  categories: string[]
  wallets: Wallet[]
  forms: FormTemplate[]
  schedule?: ScheduleItem[]
}

export function unpackProfiles(data: MobileAppData): Pocket[] {
  const directory: ProfileDirectory = data.directory ?? {
    activeId: 'primary',
    profiles: [
      { id: 'primary', name: data.profileName, categories: data.categories ?? defaultCategories },
    ],
  }
  const profiles = directory.profiles.map((profile) => {
    const belongs = (item: { profileId?: string }) => (item.profileId ?? 'primary') === profile.id
    const wallets = normalizeWallets(
      keepRecoverableCards(data.wallets.filter(belongs), Date.now()),
    ).map(upgradeTemplate)
    const forms = data.forms.filter(belongs)
    // Older vaults had built-in shortcuts and no editable Home sets.
    if (!data.directory && wallets.length) {
      const defaults = initialSets(wallets)
      for (const item of defaults)
        if (!forms.some((set) => set.name === item.name)) forms.push(item)
    }
    return {
      id: profile.id,
      profileName: profile.name,
      categories: profile.categories,
      schedule: profile.schedule,
      wallets,
      forms,
    }
  })
  return profiles.sort(
    (a, b) => Number(b.id === directory.activeId) - Number(a.id === directory.activeId),
  )
}

export function packProfiles(active: Pocket, others: Pocket[]): MobileAppData {
  const profiles = [active, ...others]
  return {
    profileName: active.profileName,
    categories: active.categories,
    directory: {
      activeId: active.id,
      profiles: profiles.map(({ id, profileName, categories, schedule }) => ({
        schedule,
        id,
        name: profileName,
        categories,
      })),
    },
    wallets: profiles.flatMap((p) => p.wallets.map((card) => ({ ...card, profileId: p.id }))),
    forms: profiles.flatMap((p) => p.forms.map((set) => ({ ...set, profileId: p.id }))),
  }
}
