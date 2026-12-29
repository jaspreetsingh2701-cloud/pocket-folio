import { policyMeta } from './browserPolicy'
import type { Plugin } from 'vite'
import { product } from '../config/publication'
import {
  articleIds,
  articles,
  contactNote,
  emailLink,
  publicLinks,
  revisionLabel,
  supportEmail,
  topics,
  type ArticleId,
} from '../src/support/content.ts'

// These URLs can be served separately from the wallet. They need no scripts,
// external fonts, browser storage or unlocked session.
function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function publicPage(id: ArticleId) {
  const article = articles[id]
  const title = escapeHtml(article.title)
  const updated =
    id === 'privacy' || id === 'terms' ? `<small>${escapeHtml(revisionLabel(id))}</small>` : ''
  const canonical = id === 'privacy' || id === 'terms' ? publicLinks[id] : undefined
  const name = escapeHtml(product.appName)
  const links = articleIds
    .map((page) => {
      const current = page === id ? ' aria-current="page"' : ''
      return `<a href="${page}.html"${current}>${escapeHtml(articles[page].title)}</a>`
    })
    .join('\n')
  const contact =
    id === 'contact'
      ? `
    <aside>
      <strong>${escapeHtml(supportEmail)}</strong>
      <p>${escapeHtml(contactNote)}</p>
      ${topics.map((topic) => `<a href="${escapeHtml(emailLink(topic))}">${escapeHtml(topic)}</a>`).join('')}
    </aside>`
      : ''
  const sections = article.sections
    .map(
      ([heading, text]) =>
        `<section><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(text)}</p></section>`,
    )
    .join('\n')

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${policyMeta}
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${title} · ${name}</title>
${canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : ''}
<style>
  :root {color-scheme:light dark;--paper:#fcf3e9;--ink:#332319;--accent:#804329;--line:#ddc4ad}
  @media(prefers-color-scheme:dark){:root{--paper:#191b1b;--ink:#faf9f6;--accent:#efbd83;--line:#494544}}
  body{margin:auto;max-width:44rem;padding:clamp(1rem,5vw,3rem);font:1rem/1.65 system-ui,sans-serif;background:var(--paper);color:var(--ink);overflow-wrap:anywhere}
  header,nav{display:flex;flex-wrap:wrap;align-items:center;gap:0 1.25rem}
  header{justify-content:space-between;font-size:1.1rem;font-weight:700}
  nav{border-block:1px solid var(--line);padding:.5rem 0;margin:1rem 0 2rem;font-size:.93rem}
  a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);text-underline-offset:4px}
  [aria-current]{font-weight:bold;color:inherit}
  h1,h2{font-family:Georgia,serif;line-height:1.2}
  h1{font-size:clamp(2rem,6vw,3rem);margin:0 0 .5rem}
  h2{font-size:1.3rem;margin:2rem 0 .5rem}
  p{margin:.5rem 0 1rem}
  .lead{font-size:1.12rem}
  aside{padding:1rem;border-radius:1rem;border:1px solid var(--line)}
  aside a{margin-right:1rem}
  footer{margin-top:2rem;border-top:1px solid var(--line)}
  @media print{nav,footer{display:none}section{break-inside:avoid}}
</style>
</head>
<body>
<header>${publicLinks.help ? `<a href="${escapeHtml(publicLinks.help)}">${name}</a>` : name}</header>
<nav aria-label="Help and legal information">${links}</nav>
<main><h1>${title}</h1>${updated}<p class="lead">${escapeHtml(article.summary)}</p>
${contact}
${sections}</main>
<footer><a href="help.html">Help &amp; FAQs</a></footer>
</body></html>`
}

export const supportFiles = articleIds.map((id) => id + '.html')

export function publicSupport(): Plugin {
  return {
    name: 'pocket-vault-public-support',
    configureServer(server) {
      for (const id of articleIds) {
        server.middlewares.use('/' + id + '.html', (_request, response) => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8')
          response.end(publicPage(id))
        })
      }
    },
    generateBundle() {
      for (const id of articleIds) {
        this.emitFile({ type: 'asset', fileName: id + '.html', source: publicPage(id) })
      }
    },
  }
}
