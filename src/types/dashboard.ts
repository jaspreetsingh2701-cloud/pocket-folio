import type { LucideIcon } from 'lucide-react'

export type CategoryColor = 'lavender' | 'mint' | 'peach' | 'blue'

export interface NavigationItem {
  label: string
  icon: LucideIcon
  count?: string
}

export interface CategoryItem {
  label: string
  icon: LucideIcon
  color: CategoryColor
  count: number
}

export interface RecentItem {
  title: string
  subtitle: string
  icon: LucideIcon
  tone: CategoryColor
  tag: string
}