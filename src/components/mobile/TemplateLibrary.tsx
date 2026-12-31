import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { cardIcons } from './cardIcons'
import { library, templateCategories, type CardTemplate } from './cardTemplates'
import { PageHeader } from './WalletUI'

export function TemplateLibrary({
  onPick,
  onBack,
}: {
  onPick: (template: CardTemplate) => void
  onBack: () => void
}) {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const results = library.filter((item) =>
    [item.category, item.title, ...item.fields.map((f) => f.label)].some((text) =>
      text.toLowerCase().includes(term),
    ),
  )
  return (
    <main className="mobile-content">
      <PageHeader title={t('Card templates')} onBack={onBack} />
      <input
        maxLength={limits.search}
        type="search"
        aria-label={t('Find a template')}
        placeholder={t('Search templates or details')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!results.length && (
        <p className="muted tw:mt-4">{t('No matching templates. Try a different name.')}</p>
      )}
      {templateCategories.map((category) => {
        const group = results.filter((item) => item.category === category)
        if (!group.length) return null
        return (
          <section key={category}>
            <div className="section-heading">
              <h2>{category}</h2>
            </div>
            <div className="wallet-panel action-list">
              {group.map((item) => {
                const Icon = cardIcons[item.icon]
                return (
                  <button className="answer-row" key={item.title} onClick={() => onPick(item)}>
                    <span className="card-badge" data-tone={item.tone}>
                      <Icon size={20} />
                    </span>
                    <span className="tw:flex-1 tw:min-w-0">
                      <strong>{item.title}</strong>
                      <small className="tw:block tw:truncate">
                        {item.fields.map((field) => field.label).join(', ')}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </main>
  )
}
