// Cài như ứng dụng (PWA): đăng ký service worker + bắt sự kiện "beforeinstallprompt" để hiện nút Cài.
import { useEffect, useState } from 'react'

let deferred = null
const listeners = new Set()
const notify = () => listeners.forEach((fn) => fn())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    notify()
  })
}

export function registerSW() {
  if (!('serviceWorker' in navigator)) return
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname)
  if (location.protocol !== 'https:' && !local) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}

const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream

/** { canInstall, install(), iosHint } — iosHint: iPhone/iPad không có nút cài tự động, cần hướng dẫn */
export function useInstall() {
  const [, force] = useState(0)
  useEffect(() => {
    const fn = () => force((x) => x + 1)
    listeners.add(fn)
    return () => listeners.delete(fn)
  }, [])
  if (typeof window === 'undefined' || standalone()) return { canInstall: false, iosHint: false, install: () => {} }
  return {
    canInstall: !!deferred,
    iosHint: !deferred && isIOS(),
    install: async () => {
      if (!deferred) return
      deferred.prompt()
      await deferred.userChoice.catch(() => null)
      deferred = null
      notify()
    },
  }
}
