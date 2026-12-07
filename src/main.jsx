import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ClerkProvider } from '@clerk/react'
import App from './App'
import { StoreProvider } from './lib/store'
import { CLERK_PUBLISHABLE_KEY } from './lib/config'
import './index.css'

// Get free key at https://clerk.com → Create application → Google enabled
const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || ''

function Root() {
  const inner = (
    <BrowserRouter>
      <StoreProvider>
        <App />
      </StoreProvider>
    </BrowserRouter>
  )

  if (!CLERK_KEY || CLERK_KEY.includes('YOUR_')) {
    // Still works without Clerk — admin shows setup message
    return inner
  }

  return (
    <ClerkProvider publishableKey={CLERK_KEY} afterSignOutUrl="/admin">
      {inner}
    </ClerkProvider>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
)
