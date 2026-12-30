import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import Services from './pages/Services'
import { applySkin } from './skins'
import './index.css'

const path = window.location.pathname.replace(/\/+$/, '') || '/'

// Al recargar arranca en el hero: con las secciones pineadas, el scroll recordado cae en otra
history.scrollRestoration = 'manual'
// El ancla ya hizo el salto: se borra el #seccion para que el historial no lo vuelva a abrir ahí
addEventListener('hashchange', () => history.replaceState(null, '', location.pathname + location.search))

applySkin('base')

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {path === '/servicios' ? <Services /> : <App />}
  </React.StrictMode>
)
