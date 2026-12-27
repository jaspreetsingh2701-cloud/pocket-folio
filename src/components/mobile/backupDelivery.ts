import { Capacitor, registerPlugin } from '@capacitor/core'

type Destination = 'save' | 'share'
type Delivery = 'saved' | 'download' | 'shared' | 'chooser' | 'cancelled' | 'unsupported'

const deviceBackup = registerPlugin<{
  append(options: { offset: number; data: string }): Promise<void>
  deliver(options: { size: number; destination: Destination }): Promise<{ result: Delivery }>
}>('DeviceBackup')

async function deliverToAndroid(file: File, destination: Destination) {
  // Bound bridge messages even when the vault includes large attachments.
  const chunkSize = 256 * 1024
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const chunk = file.slice(offset, offset + chunkSize)
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).split(',')[1])
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(chunk)
    })
    await deviceBackup.append({ offset, data })
  }
  const { result } = await deviceBackup.deliver({
    size: file.size,
    destination,
  })
  return result
}

export async function deliverBackup(file: File, destination: Destination): Promise<Delivery> {
  if (Capacitor.isPluginAvailable('DeviceBackup')) return deliverToAndroid(file, destination)

  if (destination === 'share') return shareBackupFile(file, navigator)

  const url = URL.createObjectURL(file)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    return 'download'
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
}

// Start the handoff directly from the button press to preserve browser user activation.
export async function shareBackupFile(
  file: File,
  browser: Partial<Pick<Navigator, 'share' | 'canShare'>>,
): Promise<Delivery> {
  const files = [file]
  if (!browser.share || (browser.canShare && !browser.canShare({ files }))) return 'unsupported'
  try {
    await browser.share({ files, title: 'Pocket Vault encrypted backup' })
    return 'shared'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    throw error
  }
}
