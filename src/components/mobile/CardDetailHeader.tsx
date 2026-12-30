import { useLanguage } from '../i18n/language'
import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronLeft, Pencil } from 'lucide-react'
import type { Wallet } from './mobileData'
import { CardHeading, IconButton } from './WalletUI'
import { useBackAction } from './useBackAction'

interface Props {
  card: Wallet
  compact: boolean
  focusId?: string
  onBack: () => void
  onRename?: () => void
  accessory?: ReactNode
  children: ReactNode
}

export function CardDetailHeader({
  card,
  compact,
  focusId,
  onBack,
  onRename,
  accessory,
  children,
}: Props) {
  const { t } = useLanguage()
  useBackAction(onBack)
  const hero = useRef<HTMLDivElement>(null)
  const toolbar = useRef<HTMLElement>(null)
  const title = useRef<HTMLElement>(null)

  useEffect(() => {
    const cover = hero.current
    const bar = toolbar.current
    const heading = title.current
    if (!cover || !heading || !bar) return
    const update = () => {
      const overlap = bar.getBoundingClientRect().bottom - cover.getBoundingClientRect().top
      const ratio = Math.min(1, Math.max(0, overlap / Math.max(1, cover.offsetHeight)))
      cover.style.setProperty('--collapse', String(ratio))
      heading.hidden = ratio < 0.95
    }
    const focus = cover.parentElement?.querySelector('.focused-detail')
    focus?.scrollIntoView({ block: 'center' })
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [card.id, compact, focusId])

  return (
    <>
      <header ref={toolbar} className="detail-toolbar tw:flex tw:items-center tw:gap-2">
        <IconButton label={t('Go back')} onClick={onBack}>
          <ChevronLeft size={20} />
        </IconButton>
        <strong className="tw:flex-1 tw:truncate" ref={title} hidden>
          {card.title}
        </strong>
        {children}
      </header>
      <div className="detail-hero" ref={hero}>
        <div className="tw:relative">
          <CardHeading card={card} compact={compact} accessory={accessory} />
          {onRename && (
            <button
              type="button"
              aria-label={t('Rename list')}
              data-tone={card.tone}
              onClick={onRename}
              className={compact ? 'card-rename compact-rename' : 'card-rename'}
            >
              <Pencil size={16} />
            </button>
          )}
        </div>
      </div>
    </>
  )
}
