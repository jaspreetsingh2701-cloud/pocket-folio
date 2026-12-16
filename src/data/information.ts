import {
  BriefcaseBusiness, CreditCard, FileText, Fingerprint, HeartPulse,
  Home, Landmark, Plane, ShieldCheck, UserRound, Wallet,
} from 'lucide-react'
import type { InformationItem } from '../types/information'

export const informationItems: InformationItem[] = [
  { id: 'passport', title: 'Passport details', description: 'Travel document ·•••• 4821', category: 'Identity', updatedAt: '2 days ago', icon: Fingerprint, tone: 'blue', fields: 6 },
  { id: 'address', title: 'Current address', description: 'Residential details', category: 'Personal', updatedAt: '5 days ago', icon: Home, tone: 'lavender', fields: 5 },
  { id: 'insurance', title: 'Health insurance', description: 'Policy information ·•••• 9014', category: 'Finance', updatedAt: '1 week ago', icon: ShieldCheck, tone: 'mint', fields: 7 },
  { id: 'employment', title: 'Employment details', description: 'Current professional profile', category: 'Work', updatedAt: '2 weeks ago', icon: BriefcaseBusiness, tone: 'peach', fields: 8 },
  { id: 'bank', title: 'Primary bank account', description: 'Banking information ·•••• 2190', category: 'Finance', updatedAt: '3 weeks ago', icon: Landmark, tone: 'mint', fields: 6 },
  { id: 'profile', title: 'Personal profile', description: 'Contact and personal details', category: 'Personal', updatedAt: '1 month ago', icon: UserRound, tone: 'lavender', fields: 9 },
  { id: 'card', title: 'Credit card', description: 'Payment details ·•••• 6632', category: 'Finance', updatedAt: '1 month ago', icon: CreditCard, tone: 'mint', fields: 5 },
  { id: 'medical', title: 'Medical profile', description: 'Emergency and health notes', category: 'Personal', updatedAt: '1 month ago', icon: HeartPulse, tone: 'lavender', fields: 4 },
  { id: 'visa', title: 'Travel visa', description: 'Travel document information', category: 'Identity', updatedAt: '2 months ago', icon: Plane, tone: 'blue', fields: 5 },
  { id: 'resume', title: 'Resume', description: 'Professional summary and experience', category: 'Work', updatedAt: '2 months ago', icon: FileText, tone: 'peach', fields: 10 },
  { id: 'tax', title: 'Tax information', description: 'Tax identifiers and filing details', category: 'Finance', updatedAt: '3 months ago', icon: Wallet, tone: 'mint', fields: 4 },
  { id: 'document', title: 'Important document', description: 'Reference document details', category: 'Documents', updatedAt: '3 months ago', icon: FileText, tone: 'blue', fields: 3 },
]
