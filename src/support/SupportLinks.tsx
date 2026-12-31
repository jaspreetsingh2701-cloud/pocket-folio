import { useLanguage } from '../components/i18n/language'
import { lazy, Suspense, useState } from 'react'
import { CircleHelp, ChevronRight } from 'lucide-react'
import { WalletSheet } from '../components/mobile/WalletSheet'
import './support.css'

const SupportDialog = lazy(() => import('./SupportDialog'))

export function SupportLinks({ entry = false }: { entry?: boolean }) {
  const { t } = useLanguage()
  const [page, open] = useState<'index' | 'terms' | 'privacy'>()
  const close = () => open(undefined)

  return (
    <>
      {entry ? (
        <nav className="vault-support-links" aria-label={t('Help and legal information')}>
          <button type="button" onClick={() => open('terms')}>
            {t('Terms')}
          </button>
          <button type="button" onClick={() => open('privacy')}>
            {t('Privacy')}
          </button>
          <button type="button" onClick={() => open('index')}>
            {t('Help & contact')}
          </button>
        </nav>
      ) : (
        <button type="button" className="data-row tw:w-full" onClick={() => open('index')}>
          <CircleHelp size={18} /> {t('Help & legal')}
          <ChevronRight size={16} className="tw:ms-auto" />
        </button>
      )}
      {page && (
        <Suspense
          fallback={
            <WalletSheet title={t('Help & legal')} onClose={close}>
              <p role="status">{t('Opening…')}</p>
            </WalletSheet>
          }
        >
          <SupportDialog initial={page} onClose={close} />
        </Suspense>
      )}
    </>
  )
}
