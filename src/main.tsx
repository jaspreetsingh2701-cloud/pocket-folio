import React from 'react'
import ReactDOM from 'react-dom/client'
import { prepareOfflineApp } from './offlineApp'
import App from './App'
import { AppBoundary } from './AppBoundary'
import './styles.css'

// The recovery URL bypasses older service workers that pinned the original home page.
const refreshing = location.pathname === '/refresh.html'
if (refreshing) history.replaceState(null, '', '/')

if (window.matchMedia('(min-width: 760px) and (display-mode: browser)').matches) {
  const fonts = document.createElement('link')
  fonts.rel = 'stylesheet'
  fonts.href =
    'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap'
  document.head.append(fonts)
}

void prepareOfflineApp(refreshing)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppBoundary>
      <App />
    </AppBoundary>
  </React.StrictMode>,
)
