import { approved, product, publicUrl, validMailbox } from '../../config/publication'

export const { publisher, supportEmail } = product
export const emailPending = !validMailbox(supportEmail)
export const publicLinks = {
  help: publicUrl(product.website),
  privacy: publicUrl(product.privacyUrl),
  terms: publicUrl(product.termsUrl),
}

export function revisionLabel(page: 'privacy' | 'terms') {
  const approval =
    page === 'privacy' ? product.privacyApprovedRevision : product.termsApprovedRevision
  const reviewed = approved(product.revision, approval)
  const date = new Date(product.revision)
  const revision = Number.isFinite(date.getTime())
    ? date.toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' })
    : 'Revision pending'
  return (reviewed && !emailPending ? '' : 'Draft · ') + 'Updated ' + revision
}

export const contactNote = emailPending
  ? 'Support email is not active yet. Choose a topic to open a draft without a recipient.'
  : 'Choose a topic to open your email app. You can review the message before sending it.'

export const topics = [
  'General question',
  'Feedback',
  'Report a problem',
  'Privacy request',
  'Security concern',
]

export function emailLink(topic: string) {
  const recipient = emailPending ? '' : supportEmail
  return `mailto:${recipient}?subject=${encodeURIComponent(product.appName + ' — ' + topic)}`
}

interface Article {
  title: string
  summary: string
  sections: [heading: string, text: string][]
}

export const articles = {
  help: {
    title: 'Help & FAQs',
    summary: 'Answers to common questions about using Pocket Vault on your phone.',
    sections: [
      [
        'Where is my vault?',
        'Open the same app or website in the same browser profile you used to create it. The Android app, different browsers and different web addresses can each hold separate vaults. If you see a setup screen unexpectedly, check the app and address before clearing anything.',
      ],
      [
        'How do I move to another phone?',
        'Save a .pfolio file from Settings → Data → Create backup. Transfer it privately. On a new phone choose Restore a backup, or open Settings → Data → Restore from backup. Use the original password or recovery key and select Verify backup. Check the totals. Done keeps your vault unchanged. Restore this backup replaces every profile. With a recovery key, set a new password and save a new backup. Check the restored data before erasing the original.',
      ],
      [
        'What if I forget my password?',
        'On the unlock screen, choose Forgot your password? Enter your recovery key and set a new password. If you can still unlock with your device, keep access while you check your recovery options. Support cannot reset your password or issue a replacement key.',
      ],
      [
        'How do I make a checklist?',
        'Choose Add card → Quick list. Enter an item or paste several lines. Tick items in place and use the tag button to group them. Change between cards and compact lists in Settings → Personalization.',
      ],
      [
        'How do I copy or edit a detail?',
        'Tap a saved answer, then choose Copy or Review. Use the menu beside the answer to edit it. With tap to edit enabled, press and hold to select. A green check briefly marks a successful copy.',
      ],
      [
        'Why didn’t I get an alarm?',
        'Schedule shows your saved events. For a reminder outside the app, add the event to your calendar, save it there and check its notification settings. Changes in Pocket Vault do not update an exported event.',
      ],
      [
        'Can I use Pocket Vault offline?',
        'In the web app, check Settings → App for offline readiness before disconnecting. Opening online maps, updating the app or sending email may require a connection.',
      ],
    ],
  },
  security: {
    title: 'Security & recovery',
    summary: 'Protect the device, the vault and any copies you take outside it.',
    sections: [
      [
        'Protect your password',
        'Use a unique master password and a screen lock. Everyone who can open the vault can switch between its profiles. Use Settings → Lock to choose an inactivity timeout. Lock the vault before handing over your phone.',
      ],
      [
        'Keep the recovery key separate',
        'Save the key somewhere private, away from this device and your backup files. Someone with your key and vault data could open the vault. The key alone cannot recreate erased data.',
      ],
      [
        'Unlock with your device',
        'Open Settings → Security → Device unlock. Supported Android devices can verify a fingerprint or face. The web app needs a compatible passkey provider. Keep your master password even after setup. Disable device unlock before sharing a device.',
      ],
      [
        'Check your backups',
        'Save a fresh encrypted backup after important changes. Keep it somewhere you control. Older backups may still open with the credentials used when they were made. Keep a separate copy before restoring over an existing vault.',
      ],
      [
        'If a device is lost',
        'Use your device provider’s lost-device controls. Secure your email and any services whose details may have been exposed. Pocket Vault cannot remotely lock or erase another installation.',
      ],
      [
        'Report a concern',
        'Choose Contact us → Security concern. Describe what happened using made-up examples. Never include your password, recovery key, vault file or screenshots of personal records.',
      ],
    ],
  },
  'delete-data': {
    title: 'Delete your data',
    summary:
      'Pocket Vault has no online account. Each installation holds its own data. These steps apply to the mobile wallet.',
    sections: [
      [
        'Remove a card',
        'Open the card menu and choose Move to recycle bin. For a linked card, choose Delete linked card and confirm. You can restore cards and their files for up to 30 days in Settings → Data → Recycle bin. The app removes expired entries during cleanup. Archiving only hides a card.',
      ],
      [
        'Delete one profile',
        'If you have more than one profile, go to Settings → Profiles and open the menu beside the profile name. Choose Delete profile and confirm with your master password. This permanently removes the profile and its records, including its recycle bin. Existing backups are unchanged.',
      ],
      [
        'Erase this vault',
        'Keep an encrypted backup first if you want to recover your records. Open Settings → Data → Reset app data → Erase all profiles on this device. Enter your master password, type RESET and confirm. This removes all profiles, cards, files, sets and app preferences in this installation. You cannot undo it in the app.',
      ],
      [
        'If you cannot unlock',
        'Try your recovery key first. To discard an inaccessible vault, clear this site’s data in your browser or clear the Android app’s storage in device settings. This can permanently remove the only copy. Removing a home screen shortcut may leave the browser’s data intact.',
      ],
      [
        'Check other copies',
        'Delete any backups, downloaded files, PDFs, calendar entries, shared copies and original photos separately. Review device backups, clipboard history, passkeys and any other installations. Files already sent to someone else may remain with them.',
      ],
      [
        'Support messages',
        'To ask about email you sent to support, choose Contact us → Privacy request. Do not attach a vault or recovery key. Erasing local data does not delete email.',
      ],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    summary:
      'Pocket Vault stores your vault on your device. We do not operate a cloud vault, require a Pocket Vault account, sell personal information or include advertising or analytics trackers.',
    sections: [
      [
        'Who provides Pocket Vault',
        `${publisher} provides the app. This policy covers the browser app, installed web app and Android app. It explains what happens on your device and what can leave it.`,
      ],
      [
        'What you save',
        'You decide what to enter. Profiles, identity and contact details, addresses, financial and employment information, health-related notes, lists, schedules, places, photos and documents can contain sensitive information. The app uses these records locally to organise, search, display, fill and export your information. We do not receive your vault through ordinary use.',
      ],
      [
        'Storage and unlocking',
        'Pocket Vault encrypts saved vault records and attachments on your device. While unlocked, the app uses readable data in memory. The web app keeps your active unlock key in memory. Reloading the page or opening another tab requires unlocking again, even with automatic locking turned off. Local settings, backup dates, storage preferences, app files and some unlock metadata are stored separately from encrypted records.',
      ],
      [
        'Device features',
        'If you enable device unlock, Android or your passkey provider verifies you. Pocket Vault uses the result and protected key material to unlock the vault. It does not receive your fingerprint or face image. Your provider may sync passkeys or device backups according to your settings.',
      ],
      [
        'Optional voice search',
        'When you tap the microphone, Pocket Vault requests on-device speech recognition. If unavailable, use typed search. The app does not save recordings or a search history. Language choices are saved on this device. Searching other profiles in the unlocked vault requires confirmation.',
      ],
      [
        'Attachments and the clipboard',
        'The camera or file picker supplies images and files you choose. Copying places readable information on the system clipboard. The app can read the clipboard when you paste a Maps link or when checking whether a copy is still yours to clear. Answers use a 30-second default and clear on lock when enabled. Recovery keys have a maximum delay of 30 seconds. Clearing depends on app focus and permissions. Clipboard history and other apps can retain copies even if clearing succeeds.',
      ],
      [
        'Connections and other services',
        'Loading the web app or checking for updates sends ordinary requests to the web host, which may receive your IP address, request time and browser information. The wide browser layout requests fonts from Google Fonts. The host and font provider may keep request logs under their own policies. These requests do not include your saved vault entries.',
      ],
      [
        'What you choose to share',
        'Opening Google Maps can send your query or place to Google. Calendar links can send event details, including dates and locations, to Google or Microsoft. A device calendar or sharing app receives the information you pass to it. These services may sync data or keep history. Review the destination and its privacy settings.',
      ],
      [
        'Exports and backups',
        'Encrypted .pfolio backups include all profiles. Shared text, PDFs, calendar files and exported attachments can be readable outside the vault. Android may temporarily cache encrypted files for sharing. The app checks for cached transfers older than a day when preparing another transfer. Copies you save or send are controlled by you and the recipient.',
      ],
      [
        'Retention and deletion',
        'Your vault stays in local storage until you erase it or your browser or device removes it. Cards in the recycle bin can be restored for up to 30 days. To erase the vault, choose Settings → Data → Reset app data → Erase all profiles on this device. Other installations and external copies need separate deletion.',
      ],
      [
        'Questions and your choices',
        'You can inspect, correct, export or delete local records in the app. If you email us, we and our mail provider receive your address and whatever you send. We use messages to respond, investigate issues and improve the app. We keep correspondence only as needed for those purposes or legal obligations. Never send secrets or vault files.',
      ],
      [
        'Privacy requests',
        `For questions about information we hold, including requests for access, correction or deletion, use Contact us → Privacy request. Your rights depend on where you live and may include a complaint to your local privacy authority. We cannot access or change your local vault remotely. ${supportEmail}${emailPending ? ' is a placeholder and cannot receive requests yet.' : ' is our privacy contact.'}`,
      ],
      [
        'Changes',
        'We will update the date on this policy when it changes and draw attention to important changes in the app.',
      ],
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    summary:
      'These terms cover your use of Pocket Vault on the web and Android. Review them before creating a vault.',
    sections: [
      [
        'Using Pocket Vault',
        `${publisher} makes Pocket Vault available to help you organise and reuse your information. By using it, you agree to these terms. If you do not agree, do not use the app. You must be able to agree under the law that applies to you, or have a parent or guardian’s permission where required.`,
      ],
      [
        'Your information',
        'You keep your rights to your content. Only store or share information you are authorised to handle. Respect the privacy and rights of other people, including anyone whose records you keep in a profile.',
      ],
      [
        'Acceptable use',
        'You may use the app for lawful purposes. Do not use it to impersonate others, access someone else’s vault without permission, distribute harmful files or interfere with other users or services.',
      ],
      [
        'Safeguarding access',
        'You are responsible for your device, password, recovery key, device unlock settings and backups. Anyone who unlocks the vault can access all its profiles. We cannot recover a lost password, recreate deleted records or remotely revoke a copy you shared.',
      ],
      [
        'Check your records',
        'Keep independent copies of important documents. Check copied answers, dates and exported forms before relying on them. Confirm appointments and alerts in your calendar. Do not rely solely on Pocket Vault for emergencies, medical decisions or critical deadlines.',
      ],
      [
        'External services',
        'You decide when to open maps, calendars, email and other apps or export a file. Their providers apply their own terms and privacy policies. Check the destination before sharing sensitive information.',
      ],
      [
        'Software and updates',
        'You may install and use Pocket Vault as intended. Rights in the app and branding remain with their respective owners. Third-party components remain subject to their own licences. Features and device support may change. Keep a backup before installing updates or changing devices.',
      ],
      [
        'Availability and responsibility',
        'We cannot guarantee uninterrupted operation or recovery after data loss. To the extent permitted by law, the app is provided as available without additional warranties. These terms do not limit mandatory consumer rights or exclude liability that cannot legally be excluded.',
      ],
      [
        'Ending use and changes',
        'You can stop using the app at any time. Follow Delete your data to remove local records and check external copies. We will identify changes to these terms by date and highlight important changes in the app.',
      ],
      [
        'Contact',
        `Use Contact us for questions about these terms. ${supportEmail}${emailPending ? ' is a placeholder and is not monitored.' : ' is our support address.'}`,
      ],
    ],
  },
  contact: {
    title: 'Contact us',
    summary:
      'Ask a question, share feedback or report an issue. Pocket Vault adds only the subject to your email draft.',
    sections: [
      [
        'What to include',
        'Tell us what you expected and what happened. For a problem, mention the screen and app version from Settings → App. Use made-up examples.',
      ],
      [
        'Keep your vault private',
        'Never send passwords, recovery keys, backup files, identification numbers or screenshots that show private details. Support cannot unlock a vault.',
      ],
    ],
  },
} satisfies Record<string, Article>

export type ArticleId = keyof typeof articles
export const articleIds = Object.keys(articles) as ArticleId[]
