import { Component } from 'react'
import { isChunkLoadError, recoverFromStaleChunk } from '../lib/chunkRecovery'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, recovering: false }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  handleReload = async () => {
    this.setState({ recovering: true })
    if (isChunkLoadError(this.state.error)) {
      await recoverFromStaleChunk({ force: true })
      return
    }
    window.location.reload()
  }
  render() {
    if (this.state.error) {
      let lang = 'es'
      try {
        lang = localStorage.getItem('bs_lang_v2') === 'en' ? 'en' : 'es'
      } catch {
        lang = 'es'
      }
      const isChunk = isChunkLoadError(this.state.error)
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F3EE] text-[#2A1E19]">
          <div className="max-w-md rounded-2xl bg-white shadow-lift border border-oak-200 p-8 text-center">
            <h1 className="font-display text-2xl font-semibold mb-2">
              {isChunk
                ? lang === 'es'
                  ? 'Actualización disponible'
                  : 'Update available'
                : lang === 'es'
                  ? 'Ha ocurrido un error'
                  : 'Something went wrong'}
            </h1>
            <p className="text-sm text-oak-600 mb-5 leading-relaxed">
              {isChunk
                ? lang === 'es'
                  ? 'Se ha publicado una versión más reciente o hubo un corte al cargar el panel. Pulsa para recargar con la versión actual.'
                  : 'A newer version of the store was published or a page module failed to download. Tap below to refresh cleanly.'
                : this.state.error.message}
            </p>
            <button
              type="button"
              disabled={this.state.recovering}
              onClick={this.handleReload}
              className="rounded-md bg-oak-800 hover:bg-oak-900 text-white px-6 py-2.5 text-sm font-medium disabled:opacity-60"
            >
              {this.state.recovering
                ? lang === 'es'
                  ? 'Actualizando…'
                  : 'Refreshing…'
                : isChunk
                  ? lang === 'es'
                    ? 'Actualizar y recargar'
                    : 'Refresh now'
                  : lang === 'es'
                    ? 'Recargar página'
                    : 'Reload page'}
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
