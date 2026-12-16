import { ArrowLeft, BriefcaseBusiness } from 'lucide-react'
import type { EmploymentRecord } from './mobileData'

interface Props { records: EmploymentRecord[]; onBack: () => void }

export function MobileEmploymentHistory({ records, onBack }: Props) {
  return (
    <main className="mobile-content history-screen">
      <div className="editor-heading"><button onClick={onBack} aria-label="Back to work card"><ArrowLeft size={18} /></button><h1>Earlier employment</h1></div>
      {records.length ? records.map((record) => <section className="history-card" key={`${record.company}-${record.joiningDate}`}>
        <div className="history-title"><span><BriefcaseBusiness size={17} /></span><h2>{record.company}</h2></div>
        <div className="profile-fields">
          <div className="profile-field"><small>Joining date</small><strong>{record.joiningDate}</strong></div>
          <div className="profile-field"><small>Last working day</small><strong>{record.lastWorkingDay || '—'}</strong></div>
          <div className="profile-field"><small>Member ID</small><strong>{record.memberId}</strong></div>
        </div>
      </section>) : <p className="history-empty">No earlier employment details yet.</p>}
    </main>
  )
}
