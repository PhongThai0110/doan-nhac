import songs from '../data/songs.json'
import { POINTS, STEPS } from './constants'

export const ALL_SONGS = songs
export const REGION_KEYS = ['VN', 'KR', 'CN', 'JP', 'US']

/** Nhận 'ALL', một mã khu vực ('VN') hoặc mảng mã (['VN','KR']) */
export const toRegionList = (regions) =>
  regions === 'ALL' ? REGION_KEYS : Array.isArray(regions) ? REGION_KEYS.filter((r) => regions.includes(r)) : [regions]

export const songsOf = (regions) => {
  const set = new Set(toRegionList(regions))
  return songs.filter((s) => set.has(s.region))
}

/* ---------- độ khó ---------- */
// Dễ: 40% bài/phim nổi tiếng nhất của TỪNG khu vực · Khó: 50% ít lượt xem hơn · Thường: tất cả.
// So sánh trong từng khu vực vì lượt xem V-Pop và K-Pop/US-UK chênh nhau rất xa.
export const DIFFICULTIES = [
  { key: 'easy', label: 'Dễ', note: 'Toàn bài/phim nổi tiếng nhất' },
  { key: 'normal', label: 'Thường', note: 'Trộn tất cả' },
  { key: 'hard', label: 'Khó', note: 'Bài/phim ít lượt xem hơn' },
]
export const toDifficulty = (d) => (DIFFICULTIES.some((x) => x.key === d) ? d : 'normal')
/** Lọc một danh sách cùng khu vực theo độ khó; `views` lấy lượt xem của từng phần tử */
export function byDifficulty(list, diff, views = (x) => x.viewCount) {
  if (diff !== 'easy' && diff !== 'hard') return list
  const sorted = [...list].sort((a, b) => views(b) - views(a))
  const cut = diff === 'easy' ? Math.max(1, Math.ceil(sorted.length * 0.4)) : Math.floor(sorted.length * 0.5)
  return diff === 'easy' ? sorted.slice(0, cut) : sorted.slice(cut)
}

/** Khóa ổn định cho một tổ hợp khu vực (dùng cho Bài hôm nay) */
export const regionsKey = (regions) => toRegionList(regions).join('+')

/* ---------- random ---------- */
export function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return h >>> 0
}
export function mulberry32(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const shuffle = (arr, rnd = Math.random) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const todayKey = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/* ---------- cân bằng tần suất theo ca sĩ ---------- */
// Ca sĩ chính của một bài (bỏ phần feat. / x / & / chữ trong ngoặc): "Jack & K-ICM" -> "jack"
export const mainArtist = (artist) =>
  artist
    .replace(/\(.*?\)/g, '')
    .split(/\s+(?:ft\.?|feat\.?|x|×|&|and|with)\s+|,|×/i)[0]
    .trim()
    .toLowerCase()

// Trọng số mỗi bài = 1 / (số bài của ca sĩ đó trong khu vực) ^ ARTIST_POWER
//  - 0   : mọi BÀI ngang nhau (ca sĩ nhiều bài sẽ xuất hiện nhiều – cách cũ)
//  - 0.5 : ca sĩ có 16 bài chỉ nặng gấp 4 lần ca sĩ có 1 bài (mặc định)
//  - 1   : mọi CA SĨ ngang nhau
const ARTIST_POWER = 0.5
const artistCounts = new Map()
function countsOf(region) {
  if (!artistCounts.has(region)) {
    const c = {}
    for (const s of songsOf(region)) {
      const a = mainArtist(s.artist)
      c[a] = (c[a] || 0) + 1
    }
    artistCounts.set(region, c)
  }
  return artistCounts.get(region)
}
const weightOf = (song) => 1 / Math.pow(countsOf(song.region)[mainArtist(song.artist)], ARTIST_POWER)

function weightedPick(list, rnd = Math.random) {
  const total = list.reduce((t, s) => t + weightOf(s), 0)
  let r = rnd() * total
  for (const s of list) {
    r -= weightOf(s)
    if (r <= 0) return s
  }
  return list[list.length - 1]
}

/** Bài hôm nay: cố định theo ngày + tổ hợp khu vực đã chọn (ai chọn giống nhau sẽ ra cùng 1 bài) */
export function pickDaily(regions) {
  const keys = toRegionList(regions)
  const rnd = mulberry32(hashString(`${todayKey()}|${keys.join('+')}`))
  return weightedPick(songsOf(keys[Math.floor(rnd() * keys.length)]), rnd)
}

/**
 * Ván chơi một mình: n bài (5 / 8 / 10) từ các khu vực đã chọn.
 * - Chia đều lần lượt theo khu vực đã chọn.
 * - Trong mỗi khu vực: rút ngẫu nhiên có trọng số theo ca sĩ (xem ARTIST_POWER).
 * - Một ván không có 2 bài cùng ca sĩ chính; tránh các bài vừa nghe gần đây.
 *   (Nếu kho khu vực quá ít thì nới dần các điều kiện này.)
 */
export function pickMatch(regions, n = 5, diff = 'normal') {
  const keys = shuffle(toRegionList(regions))
  const recent = new Set(load('dn_recent', []))
  const picked = []
  const usedIds = new Set()
  const usedArtists = new Set()
  const tiers = [
    (s) => !recent.has(s.id) && !usedArtists.has(mainArtist(s.artist)),
    (s) => !usedArtists.has(mainArtist(s.artist)),
    () => true,
  ]
  for (let i = 0; i < n; i++) {
    const pool = byDifficulty(songsOf(keys[i % keys.length]), diff).filter((s) => !usedIds.has(s.id))
    let cands = []
    for (const ok of tiers) {
      cands = pool.filter(ok)
      if (cands.length) break
    }
    if (!cands.length) continue
    const s = weightedPick(cands)
    picked.push(s)
    usedIds.add(s.id)
    usedArtists.add(mainArtist(s.artist))
  }
  save('dn_recent', [...picked.map((s) => s.id), ...recent].slice(0, 120))
  return shuffle(picked)
}

/** Ván theo chủ đề: rút ngẫu nhiên n bài trong danh sách cho sẵn (ưu tiên bài chưa nghe gần đây) */
export function pickFromList(list, n) {
  const recent = new Set(load('dn_recent', []))
  const fresh = shuffle(list.filter((s) => !recent.has(s.id)))
  const old = shuffle(list.filter((s) => recent.has(s.id)))
  const picked = [...fresh, ...old].slice(0, n)
  save('dn_recent', [...picked.map((s) => s.id), ...recent].slice(0, 120))
  return shuffle(picked)
}

export const songById = (id) => songs.find((s) => s.id === id)

/* ---------- localStorage ---------- */
export function load(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

/** Phân phối lượt đoán: index 0..5 = 1s..16s, index 6 = X (không đoán ra) */
export function recordStat(song, solvedAt, key = 'dn_stats') {
  const slot = solvedAt == null ? 6 : solvedAt
  const stats = load(key, { dist: [0, 0, 0, 0, 0, 0, 0], perSong: {} })
  stats.dist[slot] += 1
  const ps = stats.perSong[song.id] ?? [0, 0, 0, 0, 0, 0, 0]
  ps[slot] += 1
  stats.perSong[song.id] = ps
  save(key, stats)
  return stats
}
export const getStats = (key = 'dn_stats') => load(key, { dist: [0, 0, 0, 0, 0, 0, 0], perSong: {} })

export function averageSeconds(dist) {
  let n = 0
  let sum = 0
  dist.slice(0, 6).forEach((c, i) => {
    n += c
    sum += c * STEPS[i]
  })
  return n ? sum / n : null
}

/* ---------- chia sẻ ---------- */
/** Tách tên ca sĩ thành các "người" để so khớp (bỏ feat., x, &, dấu phẩy…) */
const artistTokens = (artist) =>
  artist
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .split(/\s+(?:ft\.?|feat\.?|x|×|&|and|with)\s+|,|\(|\)|×/)
    .map((t) => t.replace(/[^\p{L}\p{N}]+/gu, ''))
    .filter((t) => t.length > 1)

/** Đúng ca sĩ nhưng sai bài (ô vàng – học từ Songless) */
export function sameArtist(a, b) {
  const A = artistTokens(a.artist)
  return artistTokens(b.artist).some((t) =>
    A.some((u) => u === t || (Math.min(u.length, t.length) >= 4 && (u.includes(t) || t.includes(u)))),
  )
}

export function emojiRow(round) {
  return STEPS.map((_, i) => {
    const g = round.guesses[i]
    if (!g) return '⬜'
    if (g.type === 'correct') return '🟩'
    if (g.type === 'skip') return '⬛'
    if (g.type === 'artist') return '🟨'
    return '🟥'
  }).join('')
}

export function shareText({ rounds, score, mode, kind = 'song' }) {
  const film = kind === 'film'
  const head = film
    ? mode === 'daily'
      ? `🎬 Đoán Phim – Phim hôm nay ${todayKey()}`
      : `🎬 Đoán Phim qua OST – ${score} điểm`
    : mode === 'daily'
      ? `🎵 Đoán Nhạc – Bài hôm nay ${todayKey()}`
      : `🎵 Đoán Nhạc – ${score} điểm`
  const lines = rounds.map((r) => {
    const res = r.solvedAt == null ? '❌' : `🔊 ${STEPS[r.solvedAt]}s`
    return `${emojiRow(r)} ${res}`
  })
  // Khi chạy online, kèm link để bạn bè bấm vào chơi luôn
  const url = typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol) && !/^(localhost|127\.)/.test(window.location.hostname)
    ? window.location.origin + window.location.pathname
    : ''
  return [head, ...lines, '', film ? 'Nghe nhạc phim 1 giây là biết phim gì? 🎬' : 'Nghe 1 giây là biết bài gì? ♪', url].filter((l, i, arr) => l || i < arr.length - 1).join('\n')
}

export const pointsFor = (stepIndex) => POINTS[stepIndex] ?? 0
