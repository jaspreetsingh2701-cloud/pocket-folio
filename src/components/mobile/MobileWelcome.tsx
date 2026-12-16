import { useState, type FormEvent } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'

interface Props {
  onContinue: (name: string) => void
}

export function MobileWelcome({ onContinue }: Props) {
  const [name, setName] = useState('')

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanedName = name.trim().replace(/\s+/g, ' ')
    if (cleanedName) onContinue(cleanedName)
  }

  return (
    <main className="mobile-content welcome-screen">
      <div className="welcome-brand"><span className="mobile-brand-mark"><i /><i /><i /><i /></span><strong>Pocket Folio</strong></div>
      <div className="welcome-copy">
        <span className="welcome-eyebrow"><Sparkles size={13} /> YOUR PERSONAL VAULT</span>
        <h1>Your details,<br />all in one place.</h1>
        <p>Let’s make this space yours. What should we call you?</p>
      </div>
      <form className="welcome-form" onSubmit={submit}>
        <label htmlFor="welcome-name">Your name</label>
        <input
          id="welcome-name"
          name="name"
          autoComplete="name"
          autoCapitalize="words"
          maxLength={40}
          placeholder="Enter your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <button type="submit" disabled={!name.trim()}>Continue <ArrowRight size={17} /></button>
        <small>You can change this later in your profile.</small>
      </form>
    </main>
  )
}
