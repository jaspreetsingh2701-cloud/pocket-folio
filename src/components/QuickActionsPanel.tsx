import { Archive, ArrowDownToLine, ArrowRight, Plus } from 'lucide-react'

interface QuickActionsPanelProps {
  onAddInformation: () => void
  onUploadDocument: () => void
  onCreateBackup: () => void
}

export function QuickActionsPanel({ onAddInformation, onUploadDocument, onCreateBackup }: QuickActionsPanelProps) {
  return (
    <section className="panel quick-panel">
      <div className="panel-heading"><div><h2>Quick actions</h2><p>Common tasks, one tap away.</p></div></div>
      <div className="quick-actions">
        <button onClick={onAddInformation}><span className="quick-icon lavender"><Plus size={17} /></span><span><strong>Add information</strong><small>Save something new</small></span><ArrowRight size={15} /></button>
        <button onClick={onUploadDocument}><span className="quick-icon peach"><ArrowDownToLine size={17} /></span><span><strong>Upload a document</strong><small>Keep files close at hand</small></span><ArrowRight size={15} /></button>
        <button onClick={onCreateBackup}><span className="quick-icon mint"><Archive size={17} /></span><span><strong>Create a backup</strong><small>Take your vault with you</small></span><ArrowRight size={15} /></button>
      </div>
    </section>
  )
}