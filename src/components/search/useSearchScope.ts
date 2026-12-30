import { useState } from 'react'
import { searchIntent } from './intent'

export function useSearchScope(query: string, change: (value: string) => void, multiple: boolean) {
  const [scope, setScope] = useState<'mine' | 'confirm' | 'all'>(() =>
    multiple && searchIntent(query).all ? 'confirm' : 'mine',
  )
  function edit(value: string) {
    setScope('mine')
    change(value)
  }
  function submit(value: string) {
    setScope(multiple && searchIntent(value).all ? 'confirm' : 'mine')
    change(value)
  }
  return { query, scope, setScope, edit, submit }
}
