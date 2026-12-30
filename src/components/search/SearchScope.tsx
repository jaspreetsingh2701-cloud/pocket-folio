import { useState } from 'react'
import { ArrowRight, ChevronRight, LockKeyhole, Search, UserRound, Users } from 'lucide-react'
import { templateLabel } from '../i18n/templateLabel'
import { useLanguage } from '../i18n/language'
import { WalletSheet } from '../mobile/WalletSheet'
import { CardBadge } from '../mobile/WalletUI'
import type { Pocket } from '../mobile/vaultProfiles'
import { findCards } from './findCards'
import { searchIntent } from './intent'
import type { useSearchScope } from './useSearchScope'

type Scope = ReturnType<typeof useSearchScope>
export function SearchScope({ state, profiles }: { state: Scope; profiles: Pocket[] }) {
  const { t, hi } = useLanguage()
  const { scope, setScope, query } = state
  if (profiles.length < 2) return null
  const mine = () => setScope('mine')
  const ask = () => setScope('confirm')
  const names = new Intl.ListFormat(hi ? 'hi' : 'en').format(
    profiles.slice(1).map((profile) => profile.profileName),
  )
  return (
    <>
      <div className="scope-options">
        <button aria-pressed={scope !== 'all'} onClick={mine}>
          <UserRound size={15} />
          {t('My profile', 'मेरी प्रोफ़ाइल')}
        </button>
        <button aria-pressed={scope === 'all'} onClick={scope === 'all' ? undefined : ask}>
          <Users size={16} />
          {t('All profiles', 'सभी प्रोफ़ाइल')}
        </button>
      </div>
      {scope === 'mine' && searchIntent(query).all && (
        <button className="text-action" onClick={ask}>
          {t('Include other profiles', 'बाकी प्रोफ़ाइल भी खोजें')}
          <ArrowRight size={16} />
        </button>
      )}
      {scope === 'confirm' && (
        <WalletSheet title={t('Search all profiles?', 'सभी प्रोफ़ाइल में खोजें?')} onClose={mine}>
          <Users className="tw:mx-auto tw:my-4" size={32} />
          <p className="tw:text-center tw:mb-5 tw:wrap-anywhere">
            {hi
              ? 'इस खोज में ' +
                names +
                ' को भी शामिल करें? सिर्फ़ शीर्षक और तारीखें दिखेंगी। निजी नंबर छिपे रहेंगे।'
              : 'Include ' +
                names +
                ' in this search? Only matching titles and dates will appear. Private numbers stay hidden.'}
          </p>
          <div className="tw:grid tw:grid-cols-2 tw:gap-3">
            <button className="text-action tw:justify-center" onClick={mine}>
              {t('Just me', 'सिर्फ़ मेरी')}
            </button>
            <button className="primary-action" onClick={() => setScope('all')}>
              {t('Include all', 'सभी को शामिल करें')}
            </button>
          </div>
        </WalletSheet>
      )}
    </>
  )
}

// Only project names, labels and expiry dates into a cross-profile result.
// Never switch the active pocket or offer actions on another profile's records.
function summaries(profiles: Pocket[], query: string, hi: boolean) {
  return profiles.flatMap((profile) =>
    findCards(profile.wallets, query).flatMap(({ sections }) =>
      sections.flatMap(({ card, hits, titleMatch }) => {
        const base = {
          owner: profile.profileName,
          title: card.title,
          tone: card.tone,
          icon: card.icon,
        }
        const saved = hits.filter(
          (field) =>
            !field.listItem && (field.value.trim() || field.attachments?.length || field.expiresOn),
        )
        if (saved.length)
          return saved.map((field) => ({
            ...base,
            title: hi ? templateLabel(card, field.label) : field.label,
            expiry: field.expiresOn,
          }))
        if (!titleMatch && !hits.some((field) => field.listItem)) return []
        return [{ ...base, expiry: undefined }]
      }),
    ),
  )
}

export function ProfileResults({ profiles, query }: { profiles: Pocket[]; query: string }) {
  const { t, hi } = useLanguage()
  const [index, setIndex] = useState<number>()
  const results = summaries(profiles, query, hi)
  const selected = index === undefined ? undefined : results[index]
  const close = () => setIndex(undefined)
  const expiry = (value?: string) =>
    value
      ? t('Expires ', 'वैधता ') +
        new Date(value + 'T00:00:00Z').toLocaleDateString(hi ? 'hi-IN' : 'en-GB', {
          dateStyle: 'medium',
          timeZone: 'UTC',
        })
      : t('Private', 'निजी')
  return (
    <>
      <div className="tw:flex tw:items-center tw:justify-between tw:my-3">
        <small role="status">
          {results.length} {t(results.length === 1 ? 'result' : 'results', 'नतीजे')}
        </small>
        <small className="tw:flex tw:gap-1">
          <LockKeyhole size={14} />
          {t('Private', 'निजी')}
        </small>
      </div>
      {!results.length ? (
        <p>
          {t(
            'Nothing found. Try a name, place or document.',
            'कुछ नहीं मिला। नाम, जगह या दस्तावेज़ खोजें।',
          )}
        </p>
      ) : (
        <div className="wallet-panel action-list">
          {results.map((item, i) => (
            <button key={i} onClick={() => setIndex(i)}>
              <CardBadge card={{ ...item, id: 'preview', fields: [] }} />
              <span className="tw:flex-1 tw:min-w-0 tw:wrap-anywhere">
                {item.owner} · {item.title}
                <small className="tw:block">{expiry(item.expiry)}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      )}
      {selected && (
        <WalletSheet title={t('Document', 'दस्तावेज़')} onClose={close}>
          <div className="saddle-card saddle-card--full" data-tone={selected.tone}>
            <strong className="engraved tw:truncate">{selected.title}</strong>
            <span className="card-owner engraved tw:truncate">{selected.owner}</span>
            <span className="card-caption">•••• ••••</span>
          </div>
          <p className="tw:my-4">{expiry(selected.expiry)}</p>
          <button className="primary-action" onClick={close}>
            {t('Back to results', 'नतीजों पर वापस जाएँ')}
          </button>
        </WalletSheet>
      )}
    </>
  )
}

export function Examples({ state }: { state: Scope }) {
  const { t } = useLanguage()
  const examples = [
    t('Find my passport', 'मेरा पासपोर्ट दिखाओ'),
    t('Find family passports', 'परिवार के पासपोर्ट'),
    t('Find Dubai travel', 'दुबई की यात्रा'),
  ]
  return (
    <section className="search-examples">
      <small>{t('Try another search', 'ऐसे भी खोजें')}</small>
      {examples
        .filter((item) => item !== state.query)
        .map((item) => (
          <button key={item} onClick={() => state.submit(item)}>
            <Search size={16} />
            {item}
            <ArrowRight size={15} className="tw:ml-auto" />
          </button>
        ))}
    </section>
  )
}
