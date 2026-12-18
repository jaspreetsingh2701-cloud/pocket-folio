import type { PasswordKeyEnvelope } from './passwordKdf.js'
import type { KeyEnvelope } from './crypto.js'

export interface VaultDescriptor {
  version: 1
  id: string
  createdAt: string
  passwordEnvelope: PasswordKeyEnvelope
  recovery: {
    salt: string
    wrappedKey: KeyEnvelope
  }
}

export interface VaultSession {
  readonly vaultId: string
  readonly isUnlocked: boolean
  getDataKey(): CryptoKey
  lock(): void
}

export interface PendingVaultSetup {
  recoveryKey: string
  vault: VaultDescriptor
}

export function createVaultSetup(password: string): Promise<PendingVaultSetup>
export function confirmVaultRecoveryKey(
  setup: PendingVaultSetup,
  recoveryKey: string,
): Promise<{ vault: VaultDescriptor; session: VaultSession }>
export function unlockVault(vault: VaultDescriptor, password: string): Promise<VaultSession>
export function unlockVaultWithRecoveryKey(vault: VaultDescriptor, recoveryKey: string): Promise<VaultSession>
export function recoverVaultWithNewPassword(
  vault: VaultDescriptor,
  recoveryKey: string,
  newPassword: string,
): Promise<{ vault: VaultDescriptor; session: VaultSession }>
export const vaultDescriptorVersion: number

export function serializeVaultSession(session: VaultSession): Promise<string>
export function restoreVaultSession(vault: VaultDescriptor, serializedKey: string): Promise<VaultSession>
