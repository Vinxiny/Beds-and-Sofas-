import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      let lang = 'es'
      try {
        lang = localStorage.getItem('bs_lang_v2') === 'en' ? 'en' : 'es'
      } catch {
        lang = 'es'
      }
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7F3EE] text-[#2A1E19]">
          <div className="max-w-md rounded-3xl bg-white shadow-lift border border-oak-200 p-8 text-center">
            <h1 className="font-display text-2xl font-semibold mb-2">
              {lang === 'es' ? 'Ha ocurrido un error' : 'Something went wrong'}
            </h1>
            <p className="text-sm text-oak-600 mb-4">{this.state.error.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-full bg-oak-700 text-white px-6 py-2.5 text-sm font-medium"
            >
              {lang === 'es' ? 'Recargar página' : 'Reload page'}
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
