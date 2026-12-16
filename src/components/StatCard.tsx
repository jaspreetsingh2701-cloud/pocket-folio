import type { ReactNode } from 'react'

interface StatCardProps {
  icon: ReactNode
  tone: string
  indicator: ReactNode
  value: ReactNode
  label: string
  footer: ReactNode
}

export function StatCard({ icon, tone, indicator, value, label, footer }: StatCardProps) {
  return (
    <article className="stat-card">
      <div className="stat-head"><span className={`stat-icon ${tone}`}>{icon}</span>{indicator}</div>
      <strong className="stat-number">{value}</strong>
      <span className="stat-label">{label}</span>
      <div className="stat-foot">{footer}</div>
    </article>
  )
}