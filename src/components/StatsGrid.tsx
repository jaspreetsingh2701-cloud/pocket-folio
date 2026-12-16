import { FileText, FolderClosed, Grid2X2, ShieldCheck } from 'lucide-react'
import { StatCard } from './StatCard'

export function StatsGrid() {
  return (
    <section className="stats-grid" aria-label="Vault summary">
      <StatCard icon={<Grid2X2 size={17} />} tone="lavender" indicator={<span className="stat-trend">+3 this month</span>} value="24" label="Saved information" footer={<><span className="mini-bars"><i /><i /><i /><i /><i /><i /><i /></span><span>Across 4 categories</span></>} />
      <StatCard icon={<FolderClosed size={17} />} tone="mint" indicator={<span className="stat-note">Organised</span>} value="4" label="Collections" footer={<><span className="avatar-stack"><i>P</i><i>F</i><i>W</i></span><span>Personal, finance & more</span></>} />
      <StatCard icon={<FileText size={17} />} tone="peach" indicator={<span className="stat-note">Ready when needed</span>} value="8" label="Documents" footer={<><span className="document-types">PDF <i /> JPG <i /> DOC</span><span>Securely stored</span></>} />
      <StatCard icon={<ShieldCheck size={17} />} tone="blue" indicator={<span className="stat-note positive">All good</span>} value={<>100<span className="percent">%</span></>} label="Vault health" footer={<><span className="health-line"><i /></span><span>Everything up to date</span></>} />
    </section>
  )
}