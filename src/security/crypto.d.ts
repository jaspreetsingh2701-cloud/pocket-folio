export interface KeyEnvelope {
  version: number
  algorithm: 'AES-GCM'
  kind: 'password' | 'recovery'
  vaultId: string
  nonce: string
  ciphertext: string
}

export interface EncryptedRecord {
  version: number
  algorithm: 'AES-GCM'
  vaultId: string
  recordId: string
  nonce: string
  ciphertext: string
}

export function generateDataEncryptionKey(): Promise<CryptoKey>
export function generateRecoveryKey(): string
export function deriveRecoveryWrappingKey(
  recoveryKey: string,
  salt: string | Uint8Array,
  vaultId: string,
): Promise<CryptoKey>
export function wrapDataEncryptionKey(
  dataKey: CryptoKey,
  wrappingKey: CryptoKey,
  context: { vaultId: string; kind: 'password' | 'recovery' },
): Promise<KeyEnvelope>
export function unwrapDataEncryptionKey(envelope: KeyEnvelope, wrappingKey: CryptoKey): Promise<CryptoKey>
export function encryptJson<T>(value: T, dataKey: CryptoKey, context: { vaultId: string; recordId: string }): Promise<EncryptedRecord>
export function decryptJson<T>(envelope: EncryptedRecord, dataKey: CryptoKey): Promise<T>
export function encryptBytes(value: Uint8Array | ArrayBuffer, dataKey: CryptoKey, context: { vaultId: string; recordId: string }): Promise<EncryptedRecord & { binary: true }>
export function decryptBytes(envelope: EncryptedRecord & { binary: true }, dataKey: CryptoKey): Promise<Uint8Array>
export const cryptoEnvelopeVersion: number
