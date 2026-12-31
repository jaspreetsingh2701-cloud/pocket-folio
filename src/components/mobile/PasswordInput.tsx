import { useLanguage } from '../i18n/language'
import { useEffect, useId, useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type Props = Omit<ComponentProps<'input'>, 'type'> & {
  label?: string
  secretName?: string
}

export function PasswordInput({ label, secretName = 'password', id, ...props }: Props) {
  const { hi, t } = useLanguage()
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!visible) return
    function conceal() {
      if (document.hidden) setVisible(false)
    }
    document.addEventListener('visibilitychange', conceal)
    return () => document.removeEventListener('visibilitychange', conceal)
  }, [visible])

  return (
    <>
      {label && <label htmlFor={inputId}>{label}</label>}
      <div className="vault-password-control">
        <input
          {...props}
          id={inputId}
          type={visible ? 'text' : 'password'}
          autoCapitalize="none"
          spellCheck={false}
        />
        <button
          type="button"
          className="vault-password-toggle"
          aria-controls={inputId}
          aria-label={
            hi
              ? (secretName === 'recovery key' ? 'रिकवरी कुंजी' : 'पासवर्ड') +
                (visible ? ' छिपाएँ' : ' दिखाएँ')
              : t((visible ? 'Hide ' : 'Show ') + secretName)
          }
          aria-pressed={visible}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </>
  )
}
