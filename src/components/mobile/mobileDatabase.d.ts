import type { FormTemplate, Wallet, ScheduleItem } from './mobileData'

export interface ProfileDirectory {
  activeId: string
  profiles: { id: string; name: string; categories: string[]; schedule?: ScheduleItem[] }[]
}

export interface MobileAppData {
  directory?: ProfileDirectory
  wallets: Wallet[]
  categories?: string[]
  forms: FormTemplate[]
  profileName: string
}

export function loadAppData(options: {
  storage?: Storage
  defaultWallets: Wallet[]
}): Promise<MobileAppData>

export function saveAppData(data: MobileAppData): Promise<void>

import type { VaultDescriptor, VaultSession } from '../../security/vaultLifecycle.js'

export function saveVaultDescriptor(vault: VaultDescriptor, session: VaultSession): Promise<void>
export function loadVaultDescriptor(): Promise<VaultDescriptor | null>
export function eraseVault(session: VaultSession): Promise<void>
export function saveEncryptedAppData(
  data: MobileAppData,
  session: VaultSession,
  newVault?: VaultDescriptor,
): Promise<void>
export class VaultConflictError extends Error {}
export function vaultRevision(session: VaultSession): string | null | undefined
export function isVaultCurrent(session: VaultSession): Promise<boolean>
export function loadEncryptedAppData(
  session: VaultSession,
  expectedDescriptor?: VaultDescriptor,
  draftRevision?: string | null,
): Promise<MobileAppData>
export function exportDraftBackup(
  data: MobileAppData,
  descriptor: VaultDescriptor,
  session: VaultSession,
): Promise<string>

export function clearLegacyAppData(storage?: Storage): Promise<void>

export function exportEncryptedBackup(session: VaultSession): Promise<string>
export function parseEncryptedBackup(serialized: string): {
  format: 'pocket-folio-encrypted-backup'
  formatVersion: 1 | 2 | 3
  createdAt: string
  vault: VaultDescriptor
  records: Array<Record<string, unknown>>
}
export interface VerifiedBackup {
  summary: { profiles: number; cards: number; forms: number; files: number; hasInventory: boolean }
  restore(destination?: VaultSession, newPassword?: string): Promise<VaultDescriptor>
}
export function verifyEncryptedBackup(
  serialized: string,
  session: VaultSession,
): Promise<VerifiedBackup>
export function restoreEncryptedBackup(
  serialized: string,
  session: VaultSession,
  destination?: VaultSession,
): Promise<VaultDescriptor>
