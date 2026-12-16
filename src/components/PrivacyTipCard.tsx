import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'

interface PrivacyTipCardProps {
  onExplore: () => void
}

export function PrivacyTipCard({ onExplore }: PrivacyTipCardProps) {
  return (
    <section className="tip-card">
      <div className="tip-orb orb-one" /><div className="tip-orb orb-two" />
      <div className="tip-content">
        <span className="tip-label"><Sparkles size={13} /> A LITTLE REMINDER</span>
        <h2>Good privacy is<br />quiet by design.</h2>
        <p>Your vault works offline. Your information doesn't need an account to belong to you.</p>
        <button onClick={onExplore}>Explore privacy <ArrowRight size={15} /></button>
      </div>
      <div className="tip-art" aria-hidden="true"><div className="tip-shield"><ShieldCheck size={37} /></div><div className="tip-ring ring-one" /><div className="tip-ring ring-two" /></div>
    </section>
  )
}