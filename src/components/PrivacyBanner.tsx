import { ArrowRight, Check, ShieldCheck } from 'lucide-react'

interface PrivacyBannerProps {
  onLearnMore: () => void
}

export function PrivacyBanner({ onLearnMore }: PrivacyBannerProps) {
  return (
    <section className="privacy-banner">
      <div className="privacy-icon"><ShieldCheck size={21} /></div>
      <div className="privacy-copy"><strong>Your information stays yours.</strong><span>Your vault is stored on this device. No cloud, no accounts, no tracking.</span></div>
      <div className="privacy-proof"><span className="proof-check"><Check size={12} /></span> Local-first by design</div>
      <button className="banner-arrow" aria-label="Learn about privacy" onClick={onLearnMore}><ArrowRight size={17} /></button>
    </section>
  )
}