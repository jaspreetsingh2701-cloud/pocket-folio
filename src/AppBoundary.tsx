import { Component, type ReactNode } from 'react'
import { finishLaunch } from './launch'

export class AppBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    finishLaunch()
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="launch-status" role="alert">
        <div className="launch-error">
          <h1>Pocket Vault couldn’t open</h1>
          <p>Close other Pocket Vault tabs and try again. Keep your vault and site data intact.</p>
          <a href="/">Try again</a>
        </div>
      </main>
    )
  }
}
