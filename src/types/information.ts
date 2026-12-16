import type { LucideIcon } from 'lucide-react'

export type InformationCategory = 'Personal' | 'Finance' | 'Work' | 'Identity' | 'Documents'

export interface InformationItem {
  id: string
  title: string
  description: string
  category: InformationCategory
  updatedAt: string
  icon: LucideIcon
  tone: 'lavender' | 'mint' | 'peach' | 'blue'
  fields: number
}