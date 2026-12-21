import { createContext } from 'react'

// Only attachment IDs are remembered, and only for this unlocked profile.
export const FileHistoryContext = createContext<((id: string) => void) | null>(null)
