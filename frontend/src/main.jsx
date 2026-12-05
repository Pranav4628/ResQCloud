import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import { AuthProvider } from './hooks/useAuth.jsx'
import { OnlineStatusProvider } from './hooks/useOnlineStatus.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <OnlineStatusProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </OnlineStatusProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
