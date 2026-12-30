import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import { WalletSheet } from './WalletSheet'

type Choice = number | string
type PickerProps<T extends Choice> = {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  variant?: 'field' | 'filter' | 'row'
  icon?: ReactNode
}

const searchThreshold = 8

export function WalletPicker<T extends Choice>({
  label,
  value,
  options,
  onChange,
  variant = 'field',
  icon,
}: PickerProps<T>) {
  const [open, setOpen] = useState(false)
  const current = options.find((option) => option.value === value)?.label ?? 'Choose an option'
  const trigger = (
    <button
      type="button"
      className={`picker-trigger picker-${variant} ${variant === 'row' ? 'data-row' : ''}`}
      aria-label={`${label}, ${current}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      disabled={!options.length}
      onClick={() => setOpen(true)}
    >
      {variant === 'row' && (
        <>
          {icon}
          <span className="tw:flex-1">{label}</span>
        </>
      )}
      <span className="picker-value">{current}</span>
      <ChevronDown size={17} aria-hidden />
    </button>
  )
  return (
    <>
      {variant === 'field' ? (
        <div className="form-label tw:min-w-0">
          <span className="tw:flex tw:items-center tw:gap-2">
            {icon}
            {label}
          </span>
          {trigger}
        </div>
      ) : (
        trigger
      )}
      {open && (
        <WalletSheet title={label} onClose={() => setOpen(false)}>
          <PickerOptions
            label={label}
            options={options}
            value={value}
            onChange={(next) => {
              setOpen(false)
              if (next !== value) onChange(next)
            }}
          />
        </WalletSheet>
      )}
    </>
  )
}

export function PickerOptions<T extends Choice>({
  label,
  options,
  value,
  onChange,
}: PickerProps<T>) {
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(value)
  const list = useRef<HTMLDivElement>(null)
  const term = query.trim().toLowerCase()
  const results = options.filter((option) => option.label.toLowerCase().includes(term))
  const active = results.find((option) => option.value === focused) ?? results[0]

  // Open on the current choice without bringing up the phone's keyboard.
  useEffect(() => {
    list.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()
  }, [])

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return
    const searching = event.target instanceof HTMLInputElement
    if (searching && event.key === 'Enter') {
      event.preventDefault()
      if (results.length) onChange(results[0].value)
      return
    }
    if (!results.length) return
    const last = results.length - 1
    const index = results.indexOf(active)
    let next: number
    switch (event.key) {
      case 'ArrowDown':
        next = searching ? 0 : Math.min(last, index + 1)
        break
      case 'ArrowUp':
        next = searching ? last : Math.max(0, index - 1)
        break
      case 'Home':
        if (searching) return
        next = 0
        break
      case 'End':
        if (searching) return
        next = last
        break
      default:
        return
    }
    event.preventDefault()
    const button = list.current?.children[next]
    if (button instanceof HTMLButtonElement) button.focus()
  }

  return (
    <div className="picker-body tw:grid tw:gap-3" onKeyDown={navigate}>
      {options.length >= searchThreshold && (
        <div className="picker-search tw:relative tw:flex tw:items-center">
          <Search size={17} className="tw:absolute tw:left-4 tw:pointer-events-none" aria-hidden />
          <input
            maxLength={limits.search}
            type="search"
            placeholder={t('Search options')}
            aria-label={t('Search options')}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      )}
      {results.length ? (
        <div ref={list} role="listbox" aria-label={label} className="picker-options">
          {results.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              className="tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:text-left"
              aria-selected={value === option.value}
              tabIndex={active === option ? 0 : -1}
              onFocus={() => setFocused(option.value)}
              onClick={() => onChange(option.value)}
            >
              {option.label}
              {value === option.value && (
                <span className="picker-check tw:grid tw:place-items-center tw:shrink-0 tw:rounded-full">
                  <Check size={14} strokeWidth={3} aria-hidden />
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <p role="status" className="muted tw:py-4 tw:text-center">
          {t('No matching options')}
        </p>
      )}
    </div>
  )
}
