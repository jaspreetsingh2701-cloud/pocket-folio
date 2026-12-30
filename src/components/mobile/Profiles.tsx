import { useEffect, useRef, useState } from 'react'
import { Check, Ellipsis, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useLanguage } from '../i18n/language'
import { cleanName, limits, nameLength, profileNameError } from './fieldLimits'
import { PasswordInput } from './PasswordInput'
import { WalletSheet } from './WalletSheet'
import type { Pocket } from './vaultProfiles'

interface Props {
  active: Pocket
  others: Pocket[]
  onSelect: (pocket: Pocket) => void
  onAdd: () => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string, password: string, signal: AbortSignal) => Promise<void>
}

export function Profiles(props: Props) {
  const { active, others, onSelect, onAdd } = props
  const { t } = useLanguage()
  const [editing, setEditing] = useState<string>()
  const profiles = [active, ...others]
  const profile = profiles.find((p) => p.id === editing)
  return (
    <>
      <p className="muted tw:mb-5">
        {t(
          'Each profile has its own cards and sets. One password unlocks every profile. Encrypted backups include them all.',
        )}
      </p>
      <div className="wallet-panel">
        {profiles.map((item) => (
          <div key={item.id} className="data-row">
            <button
              aria-pressed={item.id === active.id}
              className="tw:flex tw:flex-1 tw:items-center tw:gap-2 tw:min-w-0 tw:min-h-11"
              onClick={() => onSelect(item)}
            >
              <UserRound size={18} />
              <strong className="tw:flex-1 tw:text-start tw:break-all">{item.profileName}</strong>
              {item.id === active.id && <Check size={18} />}
            </button>
            <button
              className="tw:size-11 tw:grid tw:place-items-center"
              aria-label={t('Manage profile') + ' ' + item.profileName}
              onClick={() => setEditing(item.id)}
            >
              <Ellipsis size={19} />
            </button>
          </div>
        ))}
      </div>
      <button className="primary-action add-profile tw:mt-6" onClick={onAdd}>
        <Plus size={18} />
        {t('Add profile')}
      </button>
      {profile && (
        <ManageProfile
          key={profile.id}
          profile={profile}
          remaining={profiles.filter((p) => p !== profile)}
          active={profile === active}
          onRename={props.onRename}
          onDelete={props.onDelete}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  )
}

interface ManageProps extends Pick<Props, 'onRename' | 'onDelete'> {
  profile: Pocket
  remaining: Pocket[]
  active: boolean
  onClose: () => void
}

function ManageProfile({ profile, remaining, active, onRename, onDelete, onClose }: ManageProps) {
  const { t } = useLanguage()
  const [mode, setMode] = useState<'menu' | 'rename' | 'delete'>('menu')
  const [name, setName] = useState(profile.profileName)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const error = profileNameError(
    name,
    remaining.map((p) => p.profileName),
  )
  const title = { menu: 'Manage profile', rename: 'Rename profile', delete: 'Delete profile' }[mode]
  function close() {
    request.current?.abort()
    onClose()
  }
  return (
    <WalletSheet title={t(title)} onClose={close}>
      <strong className="tw:block tw:mb-4 tw:break-all">{profile.profileName}</strong>
      {mode === 'menu' && (
        <div className="wallet-panel action-list">
          <button onClick={() => setMode('rename')}>
            <Pencil size={17} />
            {t('Rename profile')}
          </button>
          {remaining.length > 0 && (
            <button className="danger" onClick={() => setMode('delete')}>
              <Trash2 size={17} />
              {t('Delete profile')}
            </button>
          )}
        </div>
      )}
      {mode === 'rename' && (
        <form
          className="tw:grid tw:gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (error) return
            onRename(profile.id, cleanName(name))
            close()
          }}
        >
          <label className="form-label">
            {t('Profile name')}
            <input required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <small>
            {nameLength(cleanName(name))} / {limits.profile}
          </small>
          {error && <p role="alert">{t(error)}</p>}
          <button className="primary-action" disabled={!!error}>
            {t('Save changes')}
          </button>
        </form>
      )}
      {mode === 'delete' && remaining.length > 0 && (
        <form
          className="tw:grid tw:gap-4"
          onSubmit={async (event) => {
            event.preventDefault()
            if (busy) return
            const controller = new AbortController()
            request.current = controller
            setBusy(true)
            setFailed(false)
            try {
              await onDelete(
                profile.id,
                String(new FormData(event.currentTarget).get('password')),
                controller.signal,
              )
              if (!controller.signal.aborted) onClose()
            } catch {
              setBusy(false)
              setFailed(true)
            }
          }}
        >
          <p>
            {t(
              'You will lose all cards, files, lists, sets and appointments in this profile. Other profiles and exported backups are unchanged. This cannot be undone.',
            )}
          </p>
          {active && (
            <p>
              {t('Switching to')} <strong>{remaining[0].profileName}</strong>
            </p>
          )}
          <div className="form-label">
            <PasswordInput
              label={t('Master password')}
              name="password"
              autoComplete="current-password"
              required
            />
          </div>
          {failed && <p role="alert">{t('Could not verify the master password.')}</p>}
          <button className="primary-action danger" disabled={busy}>
            {t('Delete profile')}
          </button>
          <button type="button" className="text-action" onClick={close}>
            {t('Cancel')}
          </button>
        </form>
      )}
    </WalletSheet>
  )
}
