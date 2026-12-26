import React from 'react'

/**
 * Keeps a camera error inside the camera area (ui-ppc#134): a render error of the camera view shows the
 * fallback with "try again" instead of closing the app. `resetKey` changing (retry, other lens) remounts it.
 */
class CameraErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
    this.retry = () => this.setState({ error: null })
  }

  static getDerivedStateFromError(error) {
    return { error: error || new Error('camera') }
  }

  componentDidCatch(error) {
    this.props.onError?.(error)
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.retry()
  }

  render() {
    if (this.state.error) return this.props.renderFallback?.({ retry: this.retry, error: this.state.error }) ?? null
    return this.props.children
  }
}

export default CameraErrorBoundary
