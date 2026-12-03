// Link thách đấu: cả bộ bài/phim + kết quả của người gửi nằm gọn trong phần #c=... của link,
// nên không cần máy chủ. Người nhận mở link → chơi đúng bộ đó, đúng thứ tự → so điểm từng lượt.
import { filmRoundById } from './films'
import { songById } from './game'

const toB64url = (str) => {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64url = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

/** Kết quả từng lượt gói thành chuỗi: '0'..'5' = đoán đúng ở mốc 1s..16s, 'x' = không đoán ra */
export const resultString = (rounds) => rounds.map((r) => (r.solvedAt == null ? 'x' : String(r.solvedAt))).join('')

export function makeChallenge({ kind, rounds, name, label }) {
  const payload = {
    v: 1,
    k: kind === 'film' ? 'f' : 's',
    i: rounds.map((r) => r.song.id),
    s: rounds.reduce((t, r) => t + r.points, 0),
    r: resultString(rounds),
    n: (name || '').trim().slice(0, 24) || undefined,
    l: label || undefined,
  }
  return toB64url(JSON.stringify(payload))
}

export function challengeUrl(code) {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#c=${code}`
}

/** Đọc #c=... → { kind, queue, score, results, name, label } hoặc null nếu link hỏng */
export function readChallenge(hash = window.location.hash) {
  const m = /[#&]c=([A-Za-z0-9_-]+)/.exec(hash || '')
  if (!m) return null
  try {
    const p = JSON.parse(fromB64url(m[1]))
    if (p.v !== 1 || !Array.isArray(p.i) || !p.i.length) return null
    const kind = p.k === 'f' ? 'film' : 'song'
    const pairs = p.i.map((id, idx) => ({ item: kind === 'film' ? filmRoundById(id) : songById(id), res: p.r?.[idx] }))
    const ok = pairs.filter((x) => x.item)
    if (!ok.length) return null
    return {
      kind,
      queue: ok.map((x) => x.item),
      results: ok.map((x) => (x.res == null || x.res === 'x' ? null : Number(x.res))),
      score: Number(p.s) || 0,
      name: typeof p.n === 'string' ? p.n.slice(0, 24) : '',
      label: typeof p.l === 'string' ? p.l.slice(0, 60) : '',
      missing: pairs.length - ok.length,
    }
  } catch {
    return null
  }
}

export const clearChallengeHash = () => {
  if (/[#&]c=/.test(window.location.hash)) history.replaceState(null, '', window.location.pathname + window.location.search)
}
