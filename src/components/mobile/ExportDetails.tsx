import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { FileDown, LockKeyhole, Paperclip } from 'lucide-react'
import type { Wallet } from './mobileData'
import { exportKey, exportSections, selectedSections } from './cardExport'
import { displayValue, isPrivate } from './walletDisplay'
import { WalletSheet } from './WalletSheet'
import { MobileProfilePreview } from './MobileProfilePreview'

interface Props {
  cards: Wallet[]
  title: string
  picked?: string[]
  query?: string
  onClose: () => void
}

export function ExportDetails({ cards, title, picked = [], query, onClose }: Props) {
  const { t } = useLanguage()
  const sections = exportSections(cards, query)
  const [preview, setPreview] = useState(false)
  const [includeFiles, setIncludeFiles] = useState(false)
  const [selected, setSelected] = useState(() => {
    const ids = new Set(picked)
    return new Set(
      sections.flatMap((section) =>
        section.fields
          .filter((field) => ids.has(field.id) && field.value.trim())
          .map((field) => exportKey(section, field)),
      ),
    )
  })
  const allFields = sections.flatMap((section) => section.fields)
  const hasFiles = allFields.some((field) => field.attachments?.length)
  const output = selectedSections(sections, selected, includeFiles)
  const count = output.reduce((total, section) => total + section.fields.length, 0)
  const keysFor = (section: (typeof sections)[number]) =>
    section.fields
      .filter((field) => field.value.trim() || includeFiles)
      .map((field) => exportKey(section, field))
  const allKeys = sections.flatMap(keysFor)
  function toggle(keys: string[]) {
    setSelected((current) => {
      const next = new Set(current)
      const remove = keys.every((key) => next.has(key))
      for (const key of keys) {
        if (remove) next.delete(key)
        else next.add(key)
      }
      return next
    })
  }

  if (preview)
    return (
      <MobileProfilePreview
        cards={output}
        profileName={output.length === 1 ? output[0].title : 'Selected details'}
        onClose={() => setPreview(false)}
      />
    )

  return (
    <WalletSheet title={t('Export details')} onClose={onClose}>
      {!sections.length ? (
        <p className="muted">{t('No saved details to export.')}</p>
      ) : (
        <>
          <div className="tw:flex tw:items-center tw:justify-between tw:gap-2">
            <strong className="tw:truncate">
              {sections.length > 1 ? count + ' selected' : title}
            </strong>
            <button
              className="text-action tw:shrink-0"
              disabled={!allKeys.length}
              onClick={() => toggle(allKeys)}
            >
              {count === allKeys.length && count ? t('Clear all') : t('Select all')}
            </button>
          </div>
          <p className="muted">{t('Choose what goes in the PDF. Private values start masked.')}</p>
          {hasFiles && (
            <label className="data-row">
              <input
                type="checkbox"
                checked={includeFiles}
                onChange={(event) => {
                  const include = event.target.checked
                  setIncludeFiles(include)
                  if (!include) {
                    const next = new Set(selected)
                    for (const section of sections) {
                      for (const field of section.fields) {
                        if (!field.value.trim()) next.delete(exportKey(section, field))
                      }
                    }
                    setSelected(next)
                  }
                }}
              />
              {t('Include images and attached PDF names')}
            </label>
          )}
          <div className="export-sections tw:grid tw:gap-3 tw:my-3">
            {sections.map((section) => {
              const keys = keysFor(section)
              return (
                <div className="wallet-panel" key={section.id}>
                  {(sections.length > 1 || title !== section.title) && (
                    <div className="tw:flex tw:items-center tw:justify-between tw:gap-2">
                      <strong>{section.title}</strong>
                      {sections.length > 1 && (
                        <button
                          className="text-action"
                          disabled={!keys.length}
                          onClick={() => toggle(keys)}
                        >
                          {keys.length && keys.every((key) => selected.has(key))
                            ? t('Clear')
                            : t('All')}
                        </button>
                      )}
                    </div>
                  )}
                  {section.fields.map((field) => {
                    const key = exportKey(section, field)
                    const fileOnly = !field.value.trim()
                    return (
                      <label key={key} className="data-row tw:cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selected.has(key) && (!fileOnly || includeFiles)}
                          disabled={fileOnly && !includeFiles}
                          onChange={() => toggle([key])}
                        />
                        <span className="tw:flex-1 tw:min-w-0">
                          <strong>{field.label}</strong>
                          <small className="tw:block tw:truncate">
                            {fileOnly ? t('Attachment only') : displayValue(field)}
                          </small>
                        </span>
                        {!!field.attachments?.length && <Paperclip size={15} />}
                        {isPrivate(field) && <LockKeyhole size={15} />}
                      </label>
                    )
                  })}
                </div>
              )
            })}
          </div>
          <button className="primary-action" disabled={!count} onClick={() => setPreview(true)}>
            <FileDown size={17} />
            {t('Preview PDF (')}
            {count})
          </button>
        </>
      )}
    </WalletSheet>
  )
}
