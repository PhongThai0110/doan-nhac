// Fallback: iTunes Search API -> file preview 30s (.m4a) + ảnh bìa album
const COUNTRY = { VN: 'vn', KR: 'kr', CN: 'tw', JP: 'jp', US: 'us' }
const cache = new Map()

function jsonp(url, timeout = 8000) {
  return new Promise((resolve, reject) => {
    const cb = `__itunes_cb_${Date.now()}_${Math.random().toString(36).slice(2)}`
    const script = document.createElement('script')
    const timer = setTimeout(() => cleanup(new Error('JSONP timeout')), timeout)
    function cleanup(err, data) {
      clearTimeout(timer)
      delete window[cb]
      script.remove()
      if (err) reject(err)
      else resolve(data)
    }
    window[cb] = (data) => cleanup(null, data)
    script.onerror = () => cleanup(new Error('JSONP error'))
    script.src = `${url}&callback=${cb}`
    document.head.appendChild(script)
  })
}

async function query(term, country) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=10&country=${country}`
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch {
    return jsonp(url) // iTunes hỗ trợ JSONP khi trình duyệt chặn CORS
  }
}

const latin = (s) => s.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim()

/** Tìm preview cho 1 bài hát. Trả về { previewUrl, artworkUrl, trackName, artistName } hoặc null */
export async function findItunesPreview(song) {
  if (cache.has(song.id)) return cache.get(song.id)
  const mainArtist = song.artist.split(/ ft\.| x | & |,/i)[0].trim()
  const orig = song.originalTitle ?? song.title // iTunes tìm theo tên gốc chính xác hơn
  const terms = [
    `${orig} ${mainArtist}`,
    `${song.title} ${mainArtist}`,
    `${latin(song.altTitle)} ${mainArtist}`,
    latin(song.altTitle.split(/[(·]/).pop()) + ' ' + mainArtist.split(' ').pop(),
  ]
  const countries = [COUNTRY[song.region] ?? 'us', 'us']
  for (const country of countries) {
    for (const term of terms) {
      try {
        const data = await query(term, country)
        const hit = (data?.results ?? []).find((r) => r.previewUrl)
        if (hit) {
          const result = {
            previewUrl: hit.previewUrl,
            artworkUrl: (hit.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
            trackName: hit.trackName,
            artistName: hit.artistName,
          }
          cache.set(song.id, result)
          return result
        }
      } catch {
        /* thử term / quốc gia tiếp theo */
      }
    }
  }
  cache.set(song.id, null)
  return null
}
