export type WalletId = 'ID' | 'Work' | 'Pay' | 'PF'

export interface WalletField {
  id: string
  label: string
  value: string
  sensitive?: boolean
}

export interface Wallet {
  id: WalletId
  owner: string
  fields: WalletField[]
  tone: string
}

export const wallets: Wallet[] = [
  { id: 'ID', owner: 'Aarav Sharma', tone: 'sky', fields: [
    { id: 'full-name', label: 'Full name', value: 'Aarav Sharma' },
    { id: 'pan', label: 'PAN', value: 'ABCDE1234F', sensitive: true },
    { id: 'aadhaar', label: 'Aadhaar', value: '1234 5678 9012', sensitive: true },
    { id: 'mobile', label: 'Mobile', value: '+91 90000 00000' },
    { id: 'address', label: 'Address', value: '12 Lake View Road, Pune' },
  ] },
  { id: 'Work', owner: 'Aarav Sharma', tone: 'pink', fields: [
    { id: 'company', label: 'Company', value: 'Bluepeak Systems' },
    { id: 'joining-date', label: 'Joining date', value: '6 Mar 2023' },
    { id: 'previous-company', label: 'Previous company', value: 'Northwind Labs' },
    { id: 'last-working-day', label: 'Last working day', value: '28 Feb 2023' },
  ] },
  { id: 'Pay', owner: 'Aarav Sharma', tone: 'yellow', fields: [
    { id: 'ctc', label: 'Total CTC', value: '₹21,50,000', sensitive: true },
    { id: 'basic', label: 'Basic per month', value: '₹75,000' },
    { id: 'hra', label: 'HRA per month', value: '₹37,500' },
    { id: 'previous-ctc', label: 'Previous CTC', value: '₹12,40,000', sensitive: true },
  ] },
  { id: 'PF', owner: 'Aarav Sharma', tone: 'mint', fields: [
    { id: 'uan', label: 'UAN', value: '1000 2000 3000', sensitive: true },
    { id: 'old-member-id', label: 'Old member ID', value: 'EXM/0002/0001', sensitive: true },
    { id: 'new-member-id', label: 'New member ID', value: 'EXM/0003/0001', sensitive: true },
    { id: 'ifsc', label: 'IFSC', value: 'EXMP0000123' },
  ] },
]

export const quickSets = [
  { name: 'Job application', fields: ['full-name', 'mobile', 'company', 'joining-date'] },
  { name: 'Background check', fields: ['full-name', 'pan', 'aadhaar', 'address'] },
  { name: 'PF transfer', fields: ['full-name', 'uan', 'old-member-id', 'new-member-id'] },
  { name: 'KYC', fields: ['full-name', 'pan', 'aadhaar', 'mobile', 'address'] },
]
