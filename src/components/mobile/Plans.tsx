import { ArrowUpRight, Check, Cloud, HardDrive } from 'lucide-react'
import './plans.css'

export function Plans() {
  return (
    <div className="plan-options">
      <article>
        <div className="tw:flex tw:items-center tw:gap-2">
          <HardDrive size={19} />
          <h3>Free</h3>
          <span>
            <Check size={14} /> Current plan
          </span>
        </div>
        <p>
          Your vault stays on this device. Use it offline and move your data with encrypted backups.
        </p>
      </article>
      <article className="cloud-plan">
        <div className="tw:flex tw:items-center tw:gap-2">
          <Cloud size={21} />
          <h3>Pocket Vault Pro</h3>
          <span>Coming soon</span>
        </div>
        <p>
          With optional cloud sync, you’ll be able to keep cards and files up to date across your
          devices.
        </p>
        <a
          className="primary-action"
          href="https://pocketvault.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          View plans on pocketvault.com <ArrowUpRight size={17} aria-hidden="true" />
        </a>
        <small>Opening the website won’t share your vault or change your plan.</small>
      </article>
    </div>
  )
}
