import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { captureInstallPrompt } from './lib/installPrompt.js'

// O convite de instalação chega cedo e só pode ser usado uma vez; guardamos
// antes de qualquer tela montar.
captureInstallPrompt()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
