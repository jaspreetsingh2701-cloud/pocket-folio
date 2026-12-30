import { useLanguage } from '../i18n/language'
import { matchesTerms, searchIntent } from '../search/intent'
import { useState } from 'react'
import { ChevronRight, FileText } from 'lucide-react'
import { AttachmentViewer } from '../mobile/AttachmentViewer'
import type { Wallet } from '../mobile/mobileData'

interface Props {
  cards: Wallet[]
  query?: string
  includeRelated?: boolean
}

export function DocumentList({ cards, query = '', includeRelated = false }: Props) {
  const { t } = useLanguage()
  const [previewId, setPreviewId] = useState<string>()
  const term = query.trim().toLowerCase()
  const { terms } = searchIntent(term)
  const files = cards.flatMap((parent) => {
    const sections = includeRelated ? [parent, ...(parent.subcards ?? [])] : [parent]
    return sections.flatMap((card) =>
      card.fields.flatMap((field) => {
        const path = [parent.title, card !== parent && card.title, field.label]
          .filter(Boolean)
          .join(' · ')
        return (field.attachments ?? [])
          .filter((file) => !term || matchesTerms(path + ' ' + file.name, terms))
          .map((file) => ({ file, path }))
      }),
    )
  })
  const index = files.findIndex(({ file }) => file.id === previewId)
  return (
    <>
      {files.length === 0 && (
        <p className="desk-empty">
          {term
            ? t('No matching documents.')
            : t('No files yet. Attach a PDF or image to a card detail.')}
        </p>
      )}
      {files.map(({ file, path }) => (
        <button
          key={file.id}
          className="desk-row"
          aria-label={'Preview ' + file.name}
          onClick={() => setPreviewId(file.id)}
        >
          <FileText size={19} />
          <span className="tw:min-w-0 tw:flex-1">
            <strong>{file.name}</strong>
            <small>{path}</small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {index >= 0 && (
        <AttachmentViewer
          key={previewId}
          file={files[index].file}
          index={index}
          count={files.length}
          onNavigate={(next) => setPreviewId(files[next].file.id)}
          onClose={() => setPreviewId(undefined)}
        />
      )}
    </>
  )
}
