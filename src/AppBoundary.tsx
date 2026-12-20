import { Component, type ReactNode } from 'react'

export class AppBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="launch-status" role="alert">
        <h1>Pocket Folio couldn’t open</h1>
        <p>Close other Pocket Folio tabs and try again. Keep your vault and site data intact.</p>
        <a href="/">Try again</a>
      </main>
    )
  }
}
