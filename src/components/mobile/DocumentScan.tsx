import { useLanguage } from '../i18n/language'
import { findDocumentMatch, scanExpiry, documentLabel } from './scanDetails'
import { WalletPicker } from './WalletPicker'
import { useEffect, useRef, useState } from 'react'
import { Camera, Image, ScanLine } from 'lucide-react'
import type { Wallet, WalletField } from './mobileData'
import { PageHeader } from './WalletUI'
import { displayValue, activeCards } from './walletDisplay'
import { WalletSheet } from './WalletSheet'

interface Props {
  cards: Wallet[]
  initial?: Wallet | null
  onBack: () => void
  onSave: (target: Wallet, field: WalletField, file: File) => Promise<void>
}
export function DocumentScan({ cards, initial, onBack, onSave }: Props) {
  const { t } = useLanguage()
  const choices = activeCards(cards).flatMap((card) => [card, ...(card.subcards ?? [])])
  const [id, setId] = useState(initial?.id ?? choices[0]?.id)
  const target = choices.find((card) => card.id === id) ?? choices[0]
  const [file, setFile] = useState<File>()
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [value, setValue] = useState('')
  const [date, setDate] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [duplicate, setDuplicate] = useState<WalletField>()
  const controller = useRef<AbortController | null>(null)
  useEffect(
    () => () => {
      controller.current?.abort()
    },
    [],
  )
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  async function scan(image?: File) {
    if (!image) return
    if (
      !/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(image.type) ||
      image.size > 20 * 1024 * 1024
    ) {
      setMessage('Choose an image up to 20 MB.')
      return
    }
    const job = new AbortController()
    controller.current = job
    setFile(image)
    setUrl(URL.createObjectURL(image))
    setBusy(true)
    setMessage('Reading the document on this device…')
    try {
      const { readDocument } = await import('./readDocument')
      const text = await readDocument(image, job.signal)
      setValue(text)
      setDate(scanExpiry(text))
      setLabel(documentLabel(text))
      setMessage(
        text
          ? 'Check the name, text and expiry against the photo before saving.'
          : 'Enter the details manually.',
      )
    } catch {
      setMessage('Could not read this image. Enter the details manually.')
    } finally {
      setBusy(false)
    }
  }
  async function save(existing?: WalletField) {
    if (!file || !target || !confirmed || !label.trim() || !value.trim()) return
    setBusy(true)
    try {
      await onSave(
        target,
        {
          ...existing,
          id: existing?.id ?? crypto.randomUUID(),
          label: label.trim(),
          value: value.trim(),
          type: existing?.type ?? 'textarea',
          expiresOn: date || existing?.expiresOn,
          sensitive: true,
        },
        file,
      )
    } catch {
      setMessage('Could not save the image. Please try again.')
      setDuplicate(undefined)
    } finally {
      setBusy(false)
    }
  }
  function check() {
    if (!target) return
    const match = findDocumentMatch(target.fields, label, value)
    if (match) setDuplicate(match)
    else void save()
  }
  return (
    <main className="mobile-content">
      <PageHeader title={file ? t('Check scan') : t('Scan a document')} onBack={onBack} />
      {!file ? (
        <>
          <div className="scan-guide">
            <ScanLine size={60} />
            <strong>{t('Keep the entire document in frame')}</strong>
          </div>
          <p className="muted tw:my-4">
            {t(
              'English text recognition runs on this device. Review the result before saving.',
            )}{' '}
          </p>
          <label className="primary-action tw:relative">
            <Camera size={18} />
            {t('Take a photo')}{' '}
            <input
              type="file"
              className="tw:absolute tw:inset-0 tw:opacity-0 tw:w-full"
              accept="image/*"
              capture="environment"
              onChange={(e) => void scan(e.target.files?.[0])}
            />
          </label>
          <label className="profile-secondary tw:relative tw:mt-3">
            <Image size={18} />
            {t('Choose photo')}{' '}
            <input
              type="file"
              className="tw:absolute tw:inset-0 tw:opacity-0 tw:w-full"
              accept="image/*"
              onChange={(e) => void scan(e.target.files?.[0])}
            />
          </label>
        </>
      ) : (
        <>
          <img
            className="tw:w-full tw:max-h-56 tw:object-contain tw:rounded-xl"
            alt="Selected document"
            src={url}
          />
          <div className="tw:grid tw:gap-3 tw:my-4">
            <WalletPicker
              label={t('Save to')}
              value={target?.id ?? ''}
              options={choices.map((card) => ({ value: card.id, label: card.title }))}
              onChange={(next) => {
                setId(next)
                setConfirmed(false)
              }}
            />
            <label className="form-label">
              {t('Detail name')}{' '}
              <input
                disabled={busy}
                placeholder={t('e.g. Driving licence')}
                value={label}
                onChange={(e) => {
                  setLabel(e.target.value)
                  setConfirmed(false)
                }}
              />
            </label>
            <label className="form-label">
              {t('Extracted text')}{' '}
              <textarea
                rows={4}
                disabled={busy}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value)
                  setConfirmed(false)
                }}
              />
            </label>
            <label className="form-label">
              {t('Valid until (optional)')}{' '}
              <input
                type="date"
                disabled={busy}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setConfirmed(false)
                }}
              />
            </label>
          </div>
          <label className="data-row">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={busy}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            {t('I checked the details')}
          </label>
          <button
            className="primary-action"
            disabled={!target || busy || !confirmed || !label.trim() || !value.trim()}
            onClick={check}
          >
            {t('Check duplicates & save')}
          </button>
        </>
      )}
      <p role="status" className="muted tw:mt-3">
        {message}
      </p>
      {duplicate && (
        <WalletSheet title={t('Possible duplicate')} onClose={() => setDuplicate(undefined)}>
          <p>
            {t('Compare the saved detail in')} {target.title} {t('with this scan.')}
          </p>
          <div className="wallet-panel tw:my-3">
            {[
              {
                title: 'Saved',
                name: duplicate.label,
                answer: displayValue({ ...duplicate, sensitive: true }),
                expiry: duplicate.expiresOn,
              },
              {
                title: 'New scan',
                name: label,
                answer: displayValue({ id: 'new', label, value, sensitive: true }),
                expiry: date,
              },
            ].map((item) => (
              <div key={item.title} className="tw:py-3">
                <small>{item.title}</small>
                <strong className="tw:block">
                  {item.name} · {item.answer}
                </strong>
                <small>{item.expiry ? 'Valid until ' + item.expiry : t('No expiry entered')}</small>
              </div>
            ))}
          </div>
          <p>
            {t('Updating replaces the text and adds the new photo. Existing files')}{' '}
            {!date ? t(' and the saved expiry date') : ''} {t('stay on the detail.')}
          </p>
          <button
            className="primary-action tw:my-3"
            disabled={busy}
            onClick={() => void save(duplicate)}
          >
            {t('Update existing detail')}
          </button>
          <button className="profile-secondary" disabled={busy} onClick={() => void save()}>
            {t('Save separately')}
          </button>
          <button
            className="text-action tw:w-full"
            disabled={busy}
            onClick={() => setDuplicate(undefined)}
          >
            {t('Review scan')}
          </button>
        </WalletSheet>
      )}
    </main>
  )
}
