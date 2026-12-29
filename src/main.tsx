import { createRoot } from 'react-dom/client'
import '@fontsource-variable/source-sans-3/wght.css'
import '@fontsource-variable/source-sans-3/wght-italic.css'
import '@fontsource/zilla-slab/latin-700.css'
import './styles.css'
import { App } from './ui/App.tsx'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD) {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* works without it, just not offline */ })
  // When the app comes back to the front, move to a newer release if there is one. Lists are already saved.
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return
    try {
      const { version } = await (await fetch('./version.json', { cache: 'no-store' })).json()
      if (version && version !== __APP_VERSION__ && sessionStorage.getItem('reloaded-for') !== version) {
        sessionStorage.setItem('reloaded-for', version)
        location.reload()
      }
    } catch { /* offline */ }
  })
}
