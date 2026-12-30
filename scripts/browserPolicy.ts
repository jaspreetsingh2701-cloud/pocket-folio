// Applied to built pages and to the HTTP responses served by Vite preview.
// The deployment must also apply the response headers to worker and HTML requests.
const directives = [
  "default-src 'none'",
  "base-uri 'none'",
  "object-src 'none'",
  "form-action 'none'",
  "script-src 'self' 'wasm-unsafe-eval'", // Local password derivation and OCR
  "script-src-attr 'none'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "style-src 'self' 'unsafe-inline'", // Dynamic card colors, positioning and print styles
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:", // Local attachment previews
]

const policy = directives.join('; ')
export const browserHeaders = {
  'Content-Security-Policy': policy + "; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy':
    'camera=(), microphone=(self), on-device-speech-recognition=(self), geolocation=(), payment=(), usb=()',
}

// Android's local WebView server and static hosts may not supply HTTP headers.
// frame-ancestors is header-only, so never put it in the HTML fallback.
export const policyMeta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`
export const deploymentHeaders = [
  '/*',
  ...Object.entries(browserHeaders).map(([name, value]) => `  ${name}: ${value}`),
  '',
].join('\n')
