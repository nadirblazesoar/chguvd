import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { API_BASE_URL } from './config/api.js'

const statsPing = fetch(`${API_BASE_URL}/public/stats`, { cache: 'no-store' })
  .then(() => undefined, () => undefined)

function BootReadiness() {
  useEffect(() => {
    let active = true
    const splash = document.getElementById('boot-splash')
    const status = document.getElementById('boot-splash-status')
    let pingSettled = false
    let splashRemoved = false

    const removeSplash = () => {
      if (!active || splashRemoved || !splash) return
      splashRemoved = true
      splash.classList.add('is-hiding')
      window.setTimeout(() => splash.remove(), 300)
    }

    const settleWhenReady = () => {
      if (pingSettled) removeSplash()
    }

    const wakeupTimer = window.setTimeout(() => {
      if (active && status && !splashRemoved) {
        status.textContent = 'Waking up the server…'
      }
    }, 4000)
    const failsafeTimer = window.setTimeout(removeSplash, 60000)

    statsPing.then(() => {
      pingSettled = true
      window.clearTimeout(wakeupTimer)
      settleWhenReady()
    })

    settleWhenReady()

    return () => {
      active = false
      window.clearTimeout(wakeupTimer)
      window.clearTimeout(failsafeTimer)
    }
  }, [])

  return null
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <>
      <App />
      <BootReadiness />
    </>
  </StrictMode>,
)
