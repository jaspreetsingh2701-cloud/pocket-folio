import product from './product.json' with { type: 'json' }

export { product }

function publicDomain(host: string) {
  return (
    host.length <= 253 &&
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/i.test(
      host,
    ) &&
    !/(^|\.)(localhost|local|internal|test|invalid|example|example\.(com|org|net))$/i.test(host)
  )
}

export function validMailbox(email: string) {
  const match = /^([\w+.-]+)@([^@]+)$/.exec(email)
  if (!match || match[1].length > 64 || email.length > 254) return false
  return !/^\.|\.\.|\.$/.test(match[1]) && publicDomain(match[2])
}

export function publicUrl(value: string) {
  try {
    if (!value || /\s/.test(value) || !/^https:\/\//i.test(value)) return
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password && publicDomain(url.hostname)) {
      return url.href
    }
  } catch {
    // Incomplete settings are expected in development and internal builds.
  }
}

export function approved(revision: string, reviewed: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(revision) || revision !== reviewed) return false
  const date = new Date(revision)
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(revision)
}
