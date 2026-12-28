import { useState } from 'react'
import {
  ChevronRight,
  CircleHelp,
  ExternalLink,
  FileText,
  Mail,
  ShieldCheck,
  LockKeyhole,
  Trash2,
} from 'lucide-react'
import { WalletSheet } from '../components/mobile/WalletSheet'
import {
  articles,
  contactNote,
  emailLink,
  emailPending,
  revisionLabel,
  supportEmail,
  topics,
  type ArticleId,
} from './content'

const icons = {
  help: CircleHelp,
  contact: Mail,
  security: LockKeyhole,
  privacy: ShieldCheck,
  terms: FileText,
  'delete-data': Trash2,
}

function ContactOptions() {
  return (
    <>
      <div className="support-address">
        <strong>{supportEmail}</strong>
        <p>{contactNote}</p>
      </div>
      <div className="wallet-panel action-list">
        {topics.map((topic) => (
          <a href={emailLink(topic)} key={topic}>
            <Mail size={17} />
            {topic}
            <ExternalLink className="tw:ml-auto" size={15} />
          </a>
        ))}
      </div>
      {!emailPending && (
        <p className="muted">If your email app does not open, use the address above.</p>
      )}
    </>
  )
}

function Article({ id }: { id: ArticleId }) {
  const article = articles[id]
  return (
    <article className="support-article tw:grid tw:gap-4">
      {(id === 'privacy' || id === 'terms') && <small>{revisionLabel(id)}</small>}
      <p className="support-lead">{article.summary}</p>
      {id === 'contact' && <ContactOptions />}
      {id === 'help' ? (
        <div className="wallet-panel">
          {article.sections.map(([question, answer]) => (
            <details key={question}>
              <summary className="data-row tw:justify-between">
                {question}
                <ChevronRight size={16} className="tw:shrink-0" />
              </summary>
              <p className="tw:pb-4">{answer}</p>
            </details>
          ))}
        </div>
      ) : (
        article.sections.map(([heading, text]) => (
          <section key={heading}>
            <h3 className="tw:font-semibold tw:mb-1">{heading}</h3>
            <p>{text}</p>
          </section>
        ))
      )}
    </article>
  )
}

type Screen = ArticleId | 'index'

export default function SupportDialog({
  initial,
  onClose,
}: {
  initial: Screen
  onClose: () => void
}) {
  const [stack, setStack] = useState<Screen[]>([initial])
  const page = stack[stack.length - 1]
  const back = () => setStack((current) => current.slice(0, -1))

  function row(id: ArticleId) {
    const Icon = icons[id]
    return (
      <button
        type="button"
        className="data-row tw:w-full"
        onClick={() => setStack((current) => [...current, id])}
      >
        <Icon size={18} />
        {articles[id].title}
        <ChevronRight size={16} className="tw:ml-auto" />
      </button>
    )
  }

  return (
    <WalletSheet
      key={page}
      title={page === 'index' ? 'Help & legal' : articles[page].title}
      onBack={stack.length > 1 ? back : undefined}
      onClose={onClose}
    >
      <div className="support-body tw:grid tw:gap-4">
        {page === 'index' ? (
          <>
            <div className="wallet-panel">
              {row('help')}
              {row('contact')}
              {row('security')}
            </div>
            <div className="wallet-panel">
              {row('privacy')}
              {row('terms')}
              {row('delete-data')}
            </div>
          </>
        ) : (
          <>
            <Article id={page} />
            {page !== 'contact' && (
              <div className="wallet-panel">
                {page === 'privacy' && row('delete-data')}
                {row('contact')}
              </div>
            )}
          </>
        )}
      </div>
    </WalletSheet>
  )
}
