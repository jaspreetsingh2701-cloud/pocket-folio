import {
  BriefcaseBusiness,
  FileText,
  Fingerprint,
  FolderClosed,
  Grid2X2,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'
import type { CategoryItem, NavigationItem, RecentItem } from '../types/dashboard'

export const primaryNavigation: NavigationItem[] = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'All information', icon: Grid2X2, count: '24' },
  { label: 'Collections', icon: FolderClosed, count: '4' },
  { label: 'Documents', icon: FileText, count: '8' },
]

export const categories: CategoryItem[] = [
  { label: 'Personal', icon: UserRound, color: 'lavender', count: 8 },
  { label: 'Finance', icon: Wallet, color: 'mint', count: 6 },
  { label: 'Work', icon: BriefcaseBusiness, color: 'peach', count: 5 },
  { label: 'Identity', icon: Fingerprint, color: 'blue', count: 5 },
]

export const recentItems: RecentItem[] = [
  { title: 'Passport details', subtitle: 'Identity · Updated 2 days ago', icon: Fingerprint, tone: 'blue', tag: 'Identity' },
  { title: 'Current address', subtitle: 'Personal · Updated 5 days ago', icon: UserRound, tone: 'lavender', tag: 'Personal' },
  { title: 'Health insurance', subtitle: 'Finance · Updated 1 week ago', icon: ShieldCheck, tone: 'mint', tag: 'Finance' },
  { title: 'Employment details', subtitle: 'Work · Updated 2 weeks ago', icon: BriefcaseBusiness, tone: 'peach', tag: 'Work' },
]