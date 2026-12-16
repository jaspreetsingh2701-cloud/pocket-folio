import type { FormTemplate, Wallet } from './mobileData'

export function loadWallets(storage: Storage | undefined, fallback: Wallet[]): Wallet[]
export function saveWallets(storage: Storage | undefined, wallets: Wallet[]): boolean
export function loadForms(storage: Storage | undefined): FormTemplate[]
export function loadProfileName(storage: Storage | undefined): string
export function saveProfileName(storage: Storage | undefined, name: string): boolean
export function saveForms(storage: Storage | undefined, forms: FormTemplate[]): boolean
