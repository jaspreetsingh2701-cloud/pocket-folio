import React from 'react'
import ReactDOM from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import './styles.css'

const isLocalDevelopmentHost =
  import.meta.env.DEV &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1')

if (
  !Capacitor.isNativePlatform() &&
  'serviceWorker' in navigator &&
  (import.meta.env.PROD || isLocalDevelopmentHost)
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error: unknown) => {
      console.error('Pocket Folio offline support could not be enabled.', error)
    })
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
