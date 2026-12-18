import { Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Wallet } from './mobileData'

interface Props { cards: Wallet[]; onOpen: (wallet: Wallet) => void; onClose: () => void }

export function MobileSearch({ cards, onOpen, onClose }: Props) {
  const [query, setQuery] = useState('')
  const results = useMemo(() => {
    const term = query.trim().toLocaleLowerCase()
    if (!term) return []
    return cards.filter((card) => !card.archived && (
      card.title.toLocaleLowerCase().includes(term)
      || (card.category ?? '').toLocaleLowerCase().includes(term)
      || card.fields.some((field) => field.label.toLocaleLowerCase().includes(term) || field.value.toLocaleLowerCase().includes(term))
      || card.subcards?.some((child) => child.title.toLocaleLowerCase().includes(term)
        || child.fields.some((field) => field.label.toLocaleLowerCase().includes(term) || field.value.toLocaleLowerCase().includes(term)))
    )).slice(0, 30)
  }, [cards, query])

  return (
    <main className="mobile-content mobile-search-screen">
      <div className="editor-heading"><button onClick={onClose} aria-label="Close search"><X size={18} /></button><h1>Search your vault</h1></div>
      <label className="global-search-input"><Search size={18} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cards, labels or values…" /><button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={15} /></button></label>
      {!query.trim() ? <p className="search-empty">Search across your cards and saved fields. Sensitive values are matched locally and never sent anywhere.</p>
        : results.length ? <div className="global-search-results">{results.map((card) => {
          const matched = card.fields.filter((field) => field.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()) || field.value.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
          return <button key={card.id} className={`global-search-result wallet-${card.tone}`} onClick={() => onOpen(card)}><span><strong>{card.title}</strong><small>{card.category ?? 'Personal'} · {matched.length ? matched.map((field) => field.label).slice(0, 3).join(', ') : 'Card or subcard match'}</small></span><Search size={15} /></button>
        })}</div> : <p className="search-empty">No matching cards or fields found.</p>}
    </main>
  )
}
