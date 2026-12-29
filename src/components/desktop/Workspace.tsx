import { Suspense, useRef, useState, type ReactNode } from 'react'
import {
  CalendarDays,
  CheckSquare,
  CircleHelp,
  Files,
  KeyRound,
  Layers,
  LayoutGrid,
  ListFilter,
  LockKeyhole,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { WalletLogo } from '../WalletLogo'
import { searchCards } from '../mobile/walletDisplay'
import { useBackAction } from '../mobile/useBackAction'
import type { Wallet } from '../mobile/mobileData'
import { Overview, CardRow, type OverviewProps } from './Overview'
import { DocumentList } from './DocumentList'
import './workspace.css'

interface Props extends Omit<OverviewProps, 'onAllCards'> {
  page: string
  selected?: Wallet | null
  children?: ReactNode
  alerts?: ReactNode
  picked: number
  onReview: () => void
  onHome: () => void
  onManage: () => void
  onProfile: () => void
  onProfiles: () => void
  onSettings: () => void
  onRecovery: () => void
  onLock: () => void
}

export function WorkspaceIntro() {
  return (
    <aside className="desk-intro">
      <WalletLogo className="vault-emblem" />
      <strong>Pocket Vault</strong>
      <p>Keep your cards, documents and lists together. Open them even when you’re offline.</p>
      <span>
        <ShieldCheck size={18} /> Encrypted on this device
      </span>
    </aside>
  )
}

export function Workspace(props: Props) {
  const { name, cards, selected, onOpen, onHome, onAdd, onManage } = props
  const [query, setQuery] = useState('')
  const [documents, setDocuments] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const secondary = props.page !== 'Home' && !selected
  const searching = Boolean(query.trim()) && !secondary
  const library = Boolean(selected || searching) && !documents
  const pinned = cards.filter((card) => card.pinned)
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase()
  const matches = library ? searchCards(cards, query) : []

  function navigate(action: () => void) {
    setDocuments(false)
    setQuery('')
    action()
    window.scrollTo(0, 0)
  }
  function overview() {
    navigate(onHome)
  }
  useBackAction(!secondary && !selected && (searching || documents) ? overview : undefined)
  function openCard(card: Wallet) {
    navigate(() => onOpen(card))
  }
  function allCards() {
    if (cards.length) openCard(cards[0])
    else navigate(onManage)
  }

  return (
    <>
      <header className="desk-top">
        <button className="desk-brand" onClick={overview}>
          <WalletLogo className="tw:w-9" />
          Pocket Vault
        </button>
        <div className="desk-search">
          <Search size={17} />
          <input
            ref={search}
            aria-label="Search cards and files"
            placeholder={documents ? 'Search documents' : 'Search cards and files'}
            value={query}
            onChange={(event) => {
              if (selected || secondary) onHome()
              setQuery(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setQuery('')
              if (event.key === 'Enter' && matches.length)
                onOpen(matches[0].card, matches[0].sections[0].card)
            }}
          />
          {query && (
            <button
              aria-label="Clear search"
              onClick={() => {
                setQuery('')
                search.current?.focus()
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <span className="desk-status">
          <ShieldCheck size={17} />
          Encrypted on this device
        </span>
        <button
          className="desk-avatar"
          aria-label="Profiles"
          title={name}
          onClick={() => navigate(props.onProfiles)}
        >
          {initials}
        </button>
      </header>
      <div className="desk-body">
        <nav className="desk-nav" aria-label="Workspace">
          <span>Workspace</span>
          <button
            aria-current={!secondary && !library && !documents ? 'page' : undefined}
            onClick={overview}
          >
            <LayoutGrid />
            Overview
          </button>
          <button
            aria-current={library || props.page === 'AllCards' ? 'page' : undefined}
            onClick={allCards}
          >
            <Layers />
            All cards
          </button>
          <button
            aria-current={documents ? 'page' : undefined}
            onClick={() => {
              onHome()
              setQuery('')
              setDocuments(true)
            }}
          >
            <Files />
            Documents
          </button>
          <button
            aria-current={props.page === 'Schedule' ? 'page' : undefined}
            onClick={() => navigate(props.onSchedule)}
          >
            <CalendarDays />
            Schedule
          </button>
          <button
            aria-current={
              props.page === 'profile' || props.page === 'overview' ? 'page' : undefined
            }
            onClick={() => navigate(props.onProfile)}
          >
            <Users />
            All details
          </button>
          <button
            aria-current={props.page === 'recovery' ? 'page' : undefined}
            onClick={() => navigate(props.onRecovery)}
          >
            <KeyRound />
            Recovery
          </button>
          {pinned.length > 0 && (
            <>
              <span>Pinned</span>
              {pinned.map((card) => (
                <button key={card.id} onClick={() => openCard(card)}>
                  <i data-tone={card.tone} />
                  <b className="tw:truncate">{card.title}</b>
                </button>
              ))}
            </>
          )}
          <div className="tw:mt-auto" />
          <button
            aria-current={
              ['settings', 'Profiles', 'AddProfile', 'Expiry', 'Bin', 'Scan'].includes(props.page)
                ? 'page'
                : undefined
            }
            onClick={() => navigate(props.onSettings)}
          >
            <Settings />
            Settings
          </button>
          <a href="/help.html" target="_blank" rel="noopener noreferrer">
            <CircleHelp />
            Help &amp; support
          </a>
          <button onClick={props.onLock}>
            <LockKeyhole />
            Lock vault
          </button>
        </nav>
        <div className="desk-content">
          {props.alerts}
          {props.picked > 0 && !selected && !secondary && (
            <button className="desk-link tw:mb-3" onClick={props.onReview}>
              <CheckSquare size={16} />
              Review selected details ({props.picked})
            </button>
          )}
          {secondary ? (
            <div className="desk-page" data-page={props.page}>
              <Suspense fallback={<p role="status">Opening…</p>}>{props.children}</Suspense>
            </div>
          ) : documents ? (
            <main>
              <div className="desk-heading">
                <h1>Documents</h1>
              </div>
              <section className="desk-panel">
                <DocumentList cards={cards} includeRelated query={query} />
              </section>
            </main>
          ) : library ? (
            <>
              <div className="desk-heading">
                <div>
                  <h1>{searching ? 'Search results' : 'My workspace'}</h1>
                  <small>{name} · Personal vault</small>
                </div>
                <button className="desk-primary" onClick={onAdd}>
                  <Plus size={17} />
                  Add card
                </button>
              </div>
              <div className="desk-split">
                <section className="desk-panel desk-list" aria-label="My cards">
                  <div className="tw:flex tw:items-center tw:justify-between">
                    <h2>My cards</h2>
                    <button
                      className="desk-link"
                      onClick={() => navigate(onManage)}
                      aria-label="Manage cards"
                      title="Manage cards"
                    >
                      <ListFilter size={18} />
                    </button>
                  </div>
                  {matches.map(({ card, sections }) => (
                    <CardRow
                      key={card.id}
                      card={card}
                      active={selected?.id === card.id}
                      caption={sections[0].card !== card ? sections[0].card.title : undefined}
                      onOpen={() => onOpen(card, sections[0].card)}
                    />
                  ))}
                  {!matches.length && <p className="desk-empty">No matching cards.</p>}
                </section>
                {selected ? (
                  <div className="desk-panel desk-inspector">{props.children}</div>
                ) : (
                  <main className="desk-panel">
                    <h2>Matching files</h2>
                    <DocumentList cards={cards} includeRelated query={query} />
                  </main>
                )}
              </div>
            </>
          ) : (
            <main>
              <Overview {...props} onAllCards={allCards} />
            </main>
          )}
        </div>
      </div>
    </>
  )
}
