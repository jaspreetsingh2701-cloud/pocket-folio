import React from 'react'
import ReactDOM from 'react-dom/client'
import { prepareOfflineApp } from './offlineApp'
import App from './App'
import { AppBoundary } from './AppBoundary'
import './styles.css'

// The recovery URL bypasses older service workers that pinned the original home page.
const refreshing = location.pathname === '/refresh.html'
if (refreshing) history.replaceState(null, '', '/')

void prepareOfflineApp(refreshing)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppBoundary>
      <App />
    </AppBoundary>
  </React.StrictMode>,
)
