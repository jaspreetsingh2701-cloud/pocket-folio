export type WalletId = string

export type WalletFieldType = 'input' | 'textarea' | 'radio' | 'checkbox' | 'date' | 'number' | 'email' | 'tel' | 'url' | 'password'

export interface WalletField {
  id: string
  label: string
  value: string
  type?: WalletFieldType
  options?: string[]
  sensitive?: boolean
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
  id: WalletId
  title: string
  owner: string
  fields: WalletField[]
  tone: string
  category?: string
  pinned?: boolean
  archived?: boolean
  updatedAt?: string
  /** Legacy card-level attachments are migrated into a field on load. */
  attachments?: WalletAttachment[]
  employmentHistory?: EmploymentRecord[]
  subcards?: Wallet[]
}

export interface EmploymentRecord {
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

export interface FormTemplate {
  id: string
  name: string
  fieldIds: string[]
  customFields: WalletField[]
}

export const wallets: Wallet[] = [
  { id: 'id', title: 'ID', owner: 'Aarav Sharma', tone: 'sky', fields: [
    { id: 'full-name', label: 'Full name', value: 'Aarav Sharma' },
    { id: 'email', label: 'Email', value: 'aarav@example.com' },
    { id: 'mobile', label: 'Mobile', value: '+91 90000 00000' },
    { id: 'pan', label: 'PAN', value: 'ABCDE1234F', sensitive: true },
    { id: 'aadhaar', label: 'Aadhaar', value: '1234 5678 9012', sensitive: true },
    { id: 'driving-license', label: 'Driving license number', value: 'MH1420200012345', sensitive: true },
    { id: 'voter-id', label: 'Voter card ID number', value: 'ABC1234567', sensitive: true },
    { id: 'address', label: 'Address', value: '12 Lake View Road, Pune' },
  ] },
  { id: 'pay', title: 'Pay', owner: 'Aarav Sharma', tone: 'yellow', fields: [
    { id: 'ctc', label: 'Total CTC', value: '₹21,50,000', sensitive: true },
    { id: 'fixed', label: 'Fixed', value: '₹18,00,000', sensitive: true },
    { id: 'variable', label: 'Variable', value: '₹3,50,000', sensitive: true },
  ] },
  { id: 'pf', title: 'EPF', owner: 'Aarav Sharma', tone: 'mint', fields: [
    { id: 'uan', label: 'UAN', value: '1000 2000 3000', sensitive: true },
  ] },
  { id: 'work', title: 'Work', owner: 'Aarav Sharma', tone: 'pink', fields: [
    { id: 'company', label: 'Company', value: 'Bluepeak Systems' },
    { id: 'current-employer', label: 'Current employer', value: 'Yes' },
    { id: 'joining-date', label: 'Joining date', value: '6 Mar 2023' },
    { id: 'exit-date', label: 'Exit date', value: '' },
    { id: 'work-location', label: 'Work location', value: 'Bengaluru' },
    { id: 'work-address', label: 'Address', value: 'Bengaluru, Karnataka' },
    { id: 'has-uan', label: 'UAN available', value: 'Yes' },
    { id: 'member-id', label: 'Member ID', value: 'EXM/0003/0001', sensitive: true },
    { id: 'designation-on-exit', label: 'Designation on Exit', value: 'Lead Engineer' },
    { id: 'last-drawn-salary', label: 'Last drawn salary', value: '₹21,50,000', sensitive: true },
  ], employmentHistory: [
    { company: 'Northwind Labs', joiningDate: '10 Jun 2020', exitDate: '28 Feb 2023', lastWorkingDay: '28 Feb 2023', memberId: 'EXM/0002/0001', currentEmployer: false, workLocation: 'Pune', address: 'Pune, Maharashtra', hasUan: true, designationOnExit: 'Senior Engineer', lastDrawnSalary: '₹12,40,000' },
  ] },
]

export const quickSets = [
  { name: 'Job application', fields: ['full-name', 'mobile', 'company', 'joining-date'] },
  { name: 'Background check', fields: ['full-name', 'pan', 'aadhaar', 'address'] },
  { name: 'PF transfer', fields: ['full-name', 'uan', 'member-id'] },
  { name: 'KYC', fields: ['full-name', 'pan', 'aadhaar', 'mobile', 'address'] },
]
