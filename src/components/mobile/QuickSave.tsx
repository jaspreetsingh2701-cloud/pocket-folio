import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useState } from 'react'
import { ShieldCheck, SlidersHorizontal } from 'lucide-react'
import type { Wallet } from './mobileData'
import { MobileFieldEditor } from './MobileFieldEditor'
import { PageHeader } from './WalletUI'
import { WalletPicker } from './WalletPicker'
import {
  checkDetails,
  detailKinds,
  prepareDetails,
  reviewLines,
  suggestKind,
  type DetailInput,
  type DetailKind,
  type EntryLine,
} from './quickDetails'
import './quickSave.css'

interface Props {
  wallet: Wallet
  cards: Wallet[]
  onSave: (details: DetailInput[]) => void
  onCancel: () => void
}

export function QuickSave({ wallet, cards, onSave, onCancel }: Props) {
  const { t } = useLanguage()
  const [text, setText] = useState('')
  const [batch, setBatch] = useState(false)
  const [rows, setRows] = useState<EntryLine[]>([])
  const [choice, setChoice] = useState<DetailKind>()
  const [name, setName] = useState('')
  const [sensitive, setSensitive] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const [issue, setIssue] = useState<ReturnType<typeof checkDetails>>()
  const suggestion = suggestKind(text)
  const kind = choice ?? suggestion
  const primaryKind =
    kind === 'Note' || kind === 'Other' ? (suggestion === 'Note' ? 'Phone' : suggestion) : kind
  const choices: DetailKind[] = [primaryKind, 'Note', 'Other']
  const entries = batch ? rows : [{ kind, value: text, name }]

  function changeMode(multiple: boolean) {
    setBatch(multiple)
    if (multiple) setRows(reviewLines(text, rows))
    setIssue(undefined)
  }

  function changeText(next: string, pasted: boolean) {
    setText(next)
    setIssue(undefined)
    const multilinePaste = pasted && !batch && /[\r\n]/.test(next.trim())
    if (multilinePaste) setBatch(true)
    if (batch || multilinePaste) setRows(reviewLines(next, rows))
    if (!next.trim()) setChoice(undefined)
  }

  function save() {
    if (!text.trim()) return
    const details = prepareDetails(entries, wallet.fields, sensitive)
    const problem = checkDetails(details, wallet.fields)
    if (problem) setIssue(problem)
    else onSave(details)
  }

  if (advanced) {
    const [initial] = prepareDetails(entries, wallet.fields, sensitive)
    return (
      <MobileFieldEditor
        cards={cards}
        siblings={wallet.fields}
        initial={
          text.trim() || name.trim() ? initial : { label: '', value: '', type: 'input', sensitive }
        }
        onSave={onSave}
        onCancel={() => setAdvanced(false)}
      />
    )
  }

  return (
    <main className="mobile-content quick-save">
      <PageHeader title={wallet.title} onBack={onCancel} />
      <div className="tw:grid tw:gap-4">
        <div
          className="entry-modes tw:grid tw:grid-cols-2"
          role="group"
          aria-label={t('Add details')}
        >
          <button aria-pressed={!batch} onClick={() => changeMode(false)}>
            {t('Quick save')}
          </button>
          <button aria-pressed={batch} onClick={() => changeMode(true)}>
            {t('Paste several')}
          </button>
        </div>
        <label className="form-label">
          <span className="entry-prompt">
            {batch ? t('Paste your details') : t('What do you want to save?')}
          </span>
          <textarea
            autoFocus
            rows={3}
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="off"
            placeholder={
              batch ? t('One detail per line') : t('Type or paste a number, address or note')
            }
            maxLength={limits.paste}
            value={text}
            onChange={(event) =>
              changeText(
                event.target.value,
                (event.nativeEvent as InputEvent).inputType === 'insertFromPaste',
              )
            }
          />
        </label>
        {batch ? (
          rows.length ? (
            <div className="wallet-panel">
              {rows.map((row, index) => (
                <ReviewRow
                  key={index}
                  row={row}
                  index={index}
                  error={issue?.index === index ? issue.error : undefined}
                  onChange={(patch) => {
                    setRows(rows.map((item, i) => (i === index ? { ...item, ...patch } : item)))
                    setIssue(undefined)
                  }}
                />
              ))}
            </div>
          ) : (
            <small>
              {t('Use one line per detail. You can change each suggestion before saving.')}
            </small>
          )
        ) : (
          <>
            <div
              className="entry-kinds tw:flex tw:flex-wrap tw:gap-2"
              role="group"
              aria-label={t('Save as')}
            >
              {choices.map((option) => (
                <button
                  key={option}
                  aria-pressed={kind === option}
                  onClick={() => {
                    setChoice(option)
                    setIssue(undefined)
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
            {kind === 'Other' && (
              <label className="form-label">
                {t('Give it a name (optional)')}{' '}
                <input
                  maxLength={limits.label}
                  value={name}
                  placeholder={t('e.g. Parking spot')}
                  onChange={(event) => {
                    setName(event.target.value)
                    setIssue(undefined)
                  }}
                />
              </label>
            )}
            {issue && <p role="alert">{issue.error}</p>}
          </>
        )}
        <label className="tw:flex tw:items-center tw:gap-3">
          <input
            type="checkbox"
            checked={sensitive}
            onChange={(event) => setSensitive(event.target.checked)}
          />
          {batch ? t('Hide these details after saving') : t('Hide this detail after saving')}
        </label>
        <button className="primary-action" disabled={!text.trim()} onClick={save}>
          {batch
            ? rows.length
              ? 'Save ' + rows.length + (rows.length === 1 ? ' detail' : ' details')
              : t('Save details')
            : 'Save to ' + wallet.title}
        </button>
        {!batch && (
          <button className="text-action tw:justify-self-center" onClick={() => setAdvanced(true)}>
            <SlidersHorizontal size={16} /> {t('More options')}
          </button>
        )}
        <small className="tw:flex tw:items-center tw:justify-center tw:gap-2">
          <ShieldCheck size={15} />
          {t('Encrypted on this device')}
        </small>
      </div>
    </main>
  )
}

function ReviewRow({
  row,
  index,
  error,
  onChange,
}: {
  row: EntryLine
  index: number
  error?: string
  onChange: (patch: Partial<EntryLine>) => void
}) {
  const { t } = useLanguage()
  return (
    <div className="tw:grid tw:gap-2 tw:py-2">
      <div className="tw:flex tw:items-center tw:justify-between tw:gap-3">
        <span className="tw:min-w-0 tw:wrap-anywhere">{row.value}</span>
        <WalletPicker<DetailKind>
          variant="filter"
          label={'Save line ' + (index + 1) + ' as'}
          value={row.kind}
          options={detailKinds}
          onChange={(kind) => onChange({ kind })}
        />
      </div>
      {row.kind === 'Other' && (
        <input
          aria-label={'Name for line ' + (index + 1)}
          placeholder={t('Give it a name (optional)')}
          maxLength={limits.label}
          value={row.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      )}
      {error && (
        <p role="alert" ref={(element) => element?.scrollIntoView({ block: 'center' })}>
          {t('Line')} {index + 1} · {error}
        </p>
      )}
    </div>
  )
}
