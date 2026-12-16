import type { FormTemplate, Wallet } from './mobileData'

export interface MobileAppData {
  wallets: Wallet[]
  forms: FormTemplate[]
  profileName: string
}

export function loadAppData(options: {
  storage?: Storage
  defaultWallets: Wallet[]
}): Promise<MobileAppData>

export function saveAppData(data: MobileAppData): Promise<void>
