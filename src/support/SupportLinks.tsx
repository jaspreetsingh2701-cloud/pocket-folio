import { lazy, Suspense, useState } from 'react'
import { CircleHelp, ChevronRight } from 'lucide-react'
import { WalletSheet } from '../components/mobile/WalletSheet'
import './support.css'

const SupportDialog = lazy(() => import('./SupportDialog'))

export function SupportLinks({ entry = false }: { entry?: boolean }) {
  const [page, open] = useState<'index' | 'terms' | 'privacy'>()
  const close = () => open(undefined)

  return (
    <>
      {entry ? (
        <nav className="vault-support-links" aria-label="Help and legal information">
          <button type="button" onClick={() => open('terms')}>
            Terms
          </button>
          <button type="button" onClick={() => open('privacy')}>
            Privacy
          </button>
          <button type="button" onClick={() => open('index')}>
            Help & contact
          </button>
        </nav>
      ) : (
        <button type="button" className="data-row tw:w-full" onClick={() => open('index')}>
          <CircleHelp size={18} /> Help & legal
          <ChevronRight size={16} className="tw:ml-auto" />
        </button>
      )}
      {page && (
        <Suspense
          fallback={
            <WalletSheet title="Help & legal" onClose={close}>
              <p role="status">Opening…</p>
            </WalletSheet>
          }
        >
          <SupportDialog initial={page} onClose={close} />
        </Suspense>
      )}
    </>
  )
}
