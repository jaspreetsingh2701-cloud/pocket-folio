export type WalletId = string

export interface WalletField {
  id: string
  label: string
  value: string
  sensitive?: boolean
}

export interface Wallet {
  id: WalletId
  title: string
  owner: string
  fields: WalletField[]
  tone: string
  employmentHistory?: EmploymentRecord[]
}

export interface EmploymentRecord {
  company: string
  joiningDate: string
  lastWorkingDay: string
  memberId: string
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
    { id: 'pan', label: 'PAN', value: 'ABCDE1234F', sensitive: true },
    { id: 'aadhaar', label: 'Aadhaar', value: '1234 5678 9012', sensitive: true },
    { id: 'mobile', label: 'Mobile', value: '+91 90000 00000' },
    { id: 'address', label: 'Address', value: '12 Lake View Road, Pune' },
  ] },
  { id: 'work', title: 'Work', owner: 'Aarav Sharma', tone: 'pink', employmentHistory: [
    { company: 'Northwind Labs', joiningDate: '10 Jun 2020', lastWorkingDay: '28 Feb 2023', memberId: 'EXM/0002/0001' },
  ], fields: [
    { id: 'company', label: 'Company', value: 'Bluepeak Systems' },
    { id: 'joining-date', label: 'Joining date', value: '6 Mar 2023' },
    { id: 'member-id', label: 'Member ID', value: 'EXM/0003/0001', sensitive: true },
  ] },
  { id: 'pay', title: 'Pay', owner: 'Aarav Sharma', tone: 'yellow', fields: [
    { id: 'ctc', label: 'Total CTC', value: '₹21,50,000', sensitive: true },
    { id: 'basic', label: 'Basic per month', value: '₹75,000' },
    { id: 'hra', label: 'HRA per month', value: '₹37,500' },
    { id: 'previous-ctc', label: 'Previous CTC', value: '₹12,40,000', sensitive: true },
    { id: 'ifsc', label: 'IFSC', value: 'EXMP0000123' },
  ] },
  { id: 'pf', title: 'PF', owner: 'Aarav Sharma', tone: 'mint', fields: [
    { id: 'uan', label: 'UAN', value: '1000 2000 3000', sensitive: true },
  ] },
]

export const quickSets = [
  { name: 'Job application', fields: ['full-name', 'mobile', 'company', 'joining-date'] },
  { name: 'Background check', fields: ['full-name', 'pan', 'aadhaar', 'address'] },
  { name: 'PF transfer', fields: ['full-name', 'uan', 'member-id'] },
  { name: 'KYC', fields: ['full-name', 'pan', 'aadhaar', 'mobile', 'address'] },
]
