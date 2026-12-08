import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/components.css'
import './styles/activity.css'
import './index.css'
import './styles/night.css'
import './styles/text-size.css'
import './styles/feel.css'
import { applyPrefs } from './lib/prefs'
import App from './App.jsx'

// Text size, contrast and calm mode before the first paint
applyPrefs()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
