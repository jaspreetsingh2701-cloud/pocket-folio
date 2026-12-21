import { useConfirmation } from './useConfirmation'
import { isAndroidApp } from './androidBiometrics'
import { PasswordInput } from './PasswordInput'
import { useState } from 'react'
import { Palette, RotateCcw, Trash2 } from 'lucide-react'
import { WalletSheet } from './WalletSheet'

interface Props {
  onResetAppearance: () => void
  onErase: (password: string) => Promise<void>
}
export function ResetApp({ onResetAppearance, onErase }: Props) {
  const ask = useConfirmation()
  const [step, setStep] = useState<'options' | 'erase' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState('')
  function close() {
    if (busy) return
    setError('')
    setConfirmation('')
    setStep(null)
  }
  return (
    <>
      <button className="data-row danger tw:w-full" onClick={() => setStep('options')}>
        <RotateCcw size={17} />
        Reset app data
      </button>
      {step && (
        <WalletSheet
          title={step === 'erase' ? 'Erase all profiles?' : 'Reset app data'}
          onClose={close}
        >
          {step === 'options' ? (
            <div className="wallet-panel action-list">
              <button
                onClick={() => {
                  onResetAppearance()
                  close()
                }}
              >
                <Palette size={18} />
                Reset appearance only
              </button>
              {!isAndroidApp && (
                <button
                  onClick={async () => {
                    if (
                      await ask({
                        title: 'Refresh offline files?',
                        message:
                          'Reconnect to your app server first. Your vault data will stay on this device.',
                        action: 'Refresh',
                      })
                    )
                      window.location.assign('/refresh.html')
                  }}
                >
                  <RotateCcw size={18} />
                  Refresh offline files only
                </button>
              )}
              <button className="danger" onClick={() => setStep('erase')}>
                <Trash2 size={18} />
                Erase all profiles on this device
              </button>
            </div>
          ) : (
            <form
              className="tw:grid tw:gap-4"
              onSubmit={async (e) => {
                e.preventDefault()
                if (confirmation !== 'RESET' || busy) return
                const password = String(new FormData(e.currentTarget).get('password'))
                setBusy(true)
                try {
                  await onErase(password)
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Unable to erase the vault.')
                  setBusy(false)
                }
              }}
            >
              <p>
                This permanently removes every profile, card, file, set and preference on this
                device. Backups saved outside the app remain.
              </p>
              <button type="button" className="text-action" onClick={close}>
                Go back to export a backup
              </button>
              <div className="form-label">
                <PasswordInput
                  label="Master password"
                  name="password"
                  required
                  autoComplete="current-password"
                />
              </div>
              <label>
                Type RESET to confirm
                <input
                  autoComplete="off"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                />
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="primary-action danger" disabled={busy || confirmation !== 'RESET'}>
                Erase all profiles
              </button>
            </form>
          )}
        </WalletSheet>
      )}
    </>
  )
}
