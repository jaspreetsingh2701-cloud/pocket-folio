import { limits } from './fieldLimits'
import { useLanguage } from '../i18n/language'
import { WalletPicker } from './WalletPicker'
import { useMemo, useState } from 'react'
import { PageHeader } from './WalletUI'
import { BriefcaseBusiness, Plus } from 'lucide-react'
import type { EmploymentRecord } from './mobileData'

interface Props {
  records: EmploymentRecord[]
  onBack: () => void
  onAdd: (record: EmploymentRecord) => void
}

export function MobileEmploymentHistory({ records, onBack, onAdd }: Props) {
  const { t } = useLanguage()
  const [adding, setAdding] = useState(false)
  const [company, setCompany] = useState('')
  const [joiningDate, setJoiningDate] = useState('')
  const [exitDate, setExitDate] = useState('')
  const [workLocation, setWorkLocation] = useState('')
  const [address, setAddress] = useState('')
  const [hasUan, setHasUan] = useState('No')
  const [memberId, setMemberId] = useState('')
  const [designationOnExit, setDesignationOnExit] = useState('')
  const [lastDrawnSalary, setLastDrawnSalary] = useState('')
  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => Date.parse(b.joiningDate) - Date.parse(a.joiningDate)),
    [records],
  )
  const invalidDates = exitDate && joiningDate && exitDate < joiningDate
  const save = () => {
    if (invalidDates) return
    if (!company.trim() || !joiningDate) return
    onAdd({
      company: company.trim(),
      joiningDate,
      exitDate,
      lastWorkingDay: exitDate,
      workLocation,
      address,
      hasUan: hasUan === 'Yes',
      memberId: hasUan === 'Yes' ? memberId.trim() : '',
      designationOnExit,
      lastDrawnSalary,
      currentEmployer: false,
    })
    setAdding(false)
    setCompany('')
    setJoiningDate('')
    setExitDate('')
    setWorkLocation('')
    setAddress('')
    setHasUan('No')
    setMemberId('')
    setDesignationOnExit('')
    setLastDrawnSalary('')
  }
  return (
    <main className="mobile-content history-screen">
      <PageHeader title={t('Earlier employment')} onBack={onBack} />
      <button className="history-add-button" onClick={() => setAdding((value) => !value)}>
        <Plus size={15} /> {t('Add employment details')}
      </button>
      {adding && (
        <section className="history-card history-add-form">
          <label>
            {t('Company')}{' '}
            <input
              maxLength={limits.value.input}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </label>
          <label>
            {t('Joining date')}{' '}
            <input
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
            />
          </label>
          <label>
            {t('Exit date')}{' '}
            <input type="date" value={exitDate} onChange={(e) => setExitDate(e.target.value)} />
          </label>
          <label>
            {t('Work location')}{' '}
            <input
              maxLength={limits.value.input}
              value={workLocation}
              onChange={(e) => setWorkLocation(e.target.value)}
            />
          </label>
          <label>
            {t('Address')}{' '}
            <input
              maxLength={limits.address}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
          <WalletPicker
            label={t('UAN available')}
            value={hasUan}
            options={[
              { value: 'No', label: 'No' },
              { value: 'Yes', label: 'Yes' },
            ]}
            onChange={setHasUan}
          />
          {hasUan === 'Yes' && (
            <label>
              {t('Member ID')}{' '}
              <input
                maxLength={limits.value.input}
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
              />
            </label>
          )}
          <label>
            {t('Designation on Exit')}{' '}
            <input
              value={designationOnExit}
              onChange={(e) => setDesignationOnExit(e.target.value)}
            />
          </label>
          <label>
            {t('Last drawn salary')}{' '}
            <input
              maxLength={limits.value.input}
              value={lastDrawnSalary}
              onChange={(e) => setLastDrawnSalary(e.target.value)}
            />
          </label>
          <button
            className="save-form-button"
            onClick={save}
            disabled={!company.trim() || !joiningDate || !!invalidDates}
          >
            {t('Save employment')}
          </button>
          {invalidDates && (
            <p role="alert">{t('Exit date cannot be earlier than joining date.')}</p>
          )}
        </section>
      )}
      {sortedRecords.length ? (
        sortedRecords.map((record) => (
          <section className="history-card" key={`${record.company}-${record.joiningDate}`}>
            <div className="history-title">
              <span>
                <BriefcaseBusiness size={17} />
              </span>
              <h2>{record.company}</h2>
            </div>
            <div className="profile-fields">
              <div className="profile-field">
                <small>{t('Joining date')}</small>
                <strong>{record.joiningDate}</strong>
              </div>
              <div className="profile-field">
                <small>{t('Exit date')}</small>
                <strong>{record.exitDate || record.lastWorkingDay || '—'}</strong>
              </div>
              {record.workLocation && (
                <div className="profile-field">
                  <small>{t('Work location')}</small>
                  <strong>{record.workLocation}</strong>
                </div>
              )}
              {record.address && (
                <div className="profile-field">
                  <small>{t('Address')}</small>
                  <strong>{record.address}</strong>
                </div>
              )}
              {record.hasUan && record.memberId && (
                <div className="profile-field">
                  <small>{t('Member ID')}</small>
                  <strong>{record.memberId}</strong>
                </div>
              )}
              {record.designationOnExit && (
                <div className="profile-field">
                  <small>{t('Designation on Exit')}</small>
                  <strong>{record.designationOnExit}</strong>
                </div>
              )}
              {record.lastDrawnSalary && (
                <div className="profile-field">
                  <small>{t('Last drawn salary')}</small>
                  <strong>{record.lastDrawnSalary}</strong>
                </div>
              )}
            </div>
          </section>
        ))
      ) : (
        <p className="history-empty">{t('No earlier employment details yet.')}</p>
      )}
    </main>
  )
}
