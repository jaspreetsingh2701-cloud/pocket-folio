export type WalletId = string

export type WalletFieldType =
  | 'input'
  | 'textarea'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'number'
  | 'email'
  | 'tel'
  | 'url'
  | 'password'

export interface ListCategory {
  name: string
  icon: string
}

export interface WalletField {
  listItem?: { checked: boolean; note?: string }
  id: string
  label: string
  value: string
  type?: WalletFieldType
  options?: string[]
  sensitive?: boolean
  favourite?: boolean
  section?: string
  expiresOn?: string
  updatedAt?: string
  attachments?: WalletAttachment[]
}

export interface WalletAttachment {
  id: string
  name: string
  mimeType: string
  size: number
  createdAt?: string
  dataUrl?: string
}

export interface Wallet {
  profileId?: string
  id: WalletId
  title: string
  owner: string
  templateName?: string
  list?: { grouped: boolean; categories: ListCategory[] }
  removedFrom?: { parentId: string; index: number; record?: EmploymentRecord }
  hideEmpty?: boolean
  fields: WalletField[]
  tone: string
  category?: string
  icon?: string
  deletedAt?: string
  pinned?: boolean
  archived?: boolean
  updatedAt?: string
  /** Legacy card-level attachments are migrated into a field on load. */
  attachments?: WalletAttachment[]
  employmentHistory?: EmploymentRecord[]
  subcards?: Wallet[]
}

export interface EmploymentRecord {
  subcardId?: string
  company: string
  currentEmployer?: boolean
  joiningDate: string
  exitDate?: string
  lastWorkingDay?: string
  workLocation?: string
  address?: string
  hasUan?: boolean
  memberId: string
  designationOnExit?: string
  lastDrawnSalary?: string
}

export interface ScheduleItem {
  id: string
  kind: 'Appointment' | 'Reminder'
  title: string
  startsAt: number
  duration: number
  alertMinutes: number
  location: string
  cardId?: string
  listItemId?: string
}

export interface FormTemplate {
  id: string
  name: string
  profileId?: string
  pinned?: boolean
  lastUsed?: number
  suggestion?: string
  fieldIds: string[]
  customFields: WalletField[]
}
