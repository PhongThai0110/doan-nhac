// Service worker tối giản cho Đoán Nhạc (PWA).
// - Trang (HTML): lấy mạng trước, mất mạng thì dùng bản đã lưu → luôn nhận bản mới nhất khi online.
// - File tĩnh có mã băm (assets/…), icon, manifest, font: lấy bản đã lưu trước cho nhanh.
// - Không đụng tới YouTube / iTunes / Supabase (nhạc và bảng xếp hạng luôn cần mạng).
const CACHE = 'doan-nhac-v1'
const MAX_ASSETS = 60

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './favicon.svg'])).catch(() => {}))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function trim(cache) {
  const keys = await cache.keys()
  const assets = keys.filter((r) => r.url.includes('/assets/'))
  for (let i = 0; i < assets.length - MAX_ASSETS; i++) await cache.delete(assets[i])
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  const sameOrigin = url.origin === self.location.origin
  const isFont = url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com'
  if (!sameOrigin && !isFont) return

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('./', copy))
          return res
        })
        .catch(() => caches.match('./').then((r) => r || Response.error())),
    )
    return
  }

  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && (isFont || url.pathname.includes('/assets/') || /\.(png|svg|webmanifest)$/.test(url.pathname))) {
            const copy = res.clone()
            caches.open(CACHE).then(async (c) => {
              await c.put(req, copy)
              trim(c)
            })
          }
          return res
        }),
    ),
  )
})
