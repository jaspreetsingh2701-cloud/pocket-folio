import { Plus, Sparkles } from 'lucide-react'

interface WelcomeHeaderProps {
  onAddInformation: () => void
}

export function WelcomeHeader({ onAddInformation }: WelcomeHeaderProps) {
  return (
    <section className="welcome-row">
      <div>
        <div className="eyebrow"><Sparkles size={13} /> YOUR PERSONAL SPACE</div>
        <h1>Good afternoon, Jaspreet <span>✦</span></h1>
        <p>Everything important, right where you need it.</p>
      </div>
      <button className="primary-button" onClick={onAddInformation}><Plus size={17} /> Add information</button>
    </section>
  )
}