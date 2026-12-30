import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './sonidoStyles'
import './sonido-bridge.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Falha de registro (ex.: navegação anônima restrita) não impede o uso do app.
    });
  });
}
