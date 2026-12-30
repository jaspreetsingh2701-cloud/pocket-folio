import { useLanguage } from '../i18n/language'
import { useBackAction } from './useBackAction'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { ChevronLeft, X } from 'lucide-react'
import { IconButton } from './WalletUI'

export function WalletSheet({
  title,
  onBack,
  onClose,
  children,
}: {
  title: string
  onBack?: () => void
  onClose: () => void
  children: ReactNode
}) {
  const { t } = useLanguage()
  useBackAction(onBack ?? onClose, 'sheet')
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className="wallet-sheet"
      aria-label={title}
      ref={ref}
      onCancel={(event) => {
        event.preventDefault()
        if (onBack) onBack()
        else onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="sheet-content">
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:mb-3">
          {onBack && (
            <IconButton label={t('Go back')} onClick={onBack}>
              <ChevronLeft size={18} />
            </IconButton>
          )}
          <h2 className="tw:flex-1">{title}</h2>
          <IconButton label={t('Close')} onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
