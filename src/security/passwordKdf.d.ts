import type { KeyEnvelope } from './crypto.js'

export interface PasswordKeyEnvelope {
  version: 1
  kind: 'password'
  kdf: {
    algorithm: 'Argon2id'
    version: 19
    memoryKiB: 65536
    iterations: 3
    parallelism: 1
    salt: string
  }
  wrappedKey: KeyEnvelope
}

export function wrapDataEncryptionKeyWithPassword(
  dataKey: CryptoKey,
  password: string,
  context: { vaultId: string },
): Promise<PasswordKeyEnvelope>

export function unwrapDataEncryptionKeyWithPassword(
  envelope: PasswordKeyEnvelope,
  password: string,
): Promise<CryptoKey>

export const passwordKdfParameters: Readonly<{
  algorithm: 'Argon2id'
  version: 19
  memoryKiB: 65536
  iterations: 3
  parallelism: 1
}>
