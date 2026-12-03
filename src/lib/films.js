// Chế độ "Đoán phim": nghe OST → đoán tên phim.
// 5 nhóm chọn được (chọn nhiều như khu vực bài hát): Việt Nam · Nhật người đóng · Nhật anime · Hàn Quốc · Trung Quốc.
import films from '../data/films.json'
import { byDifficulty, hashString, load, mulberry32, save, shuffle, todayKey } from './game'
import { normalize } from './search'

export const ALL_FILMS = films
export const FILM_GROUPS = [
  { key: 'VN', label: 'Việt Nam', flag: '🇻🇳', note: 'Điện ảnh · truyền hình · web drama' },
  { key: 'JP-LIVE', label: 'Nhật · Người đóng', flag: '🇯🇵', note: 'Điện ảnh · drama' },
  { key: 'JP-ANIME', label: 'Nhật · Anime', flag: '🇯🇵', note: 'Anime TV · anime điện ảnh' },
  { key: 'KR', label: 'Hàn Quốc', flag: '🇰🇷', note: 'Drama · điện ảnh' },
  { key: 'CN', label: 'Trung Quốc', flag: '🇨🇳', note: 'Đại lục & Đài Loan · drama · điện ảnh' },
]
export const FILM_GROUP_KEYS = FILM_GROUPS.map((g) => g.key)
export const FILM_STATS_KEY = 'dn_fstats'

/** Chuẩn hoá danh sách nhóm: giữ đúng thứ tự FILM_GROUP_KEYS, bỏ khoá lạ; rỗng → Việt Nam */
export const toGroupList = (groups) => {
  const list = Array.isArray(groups) ? FILM_GROUP_KEYS.filter((g) => groups.includes(g)) : []
  return list.length ? list : ['VN']
}
export const filmsOfGroup = (group) => films.filter((f) => f.group === group)
export const filmsOf = (groups) => {
  const set = new Set(toGroupList(groups))
  return films.filter((f) => set.has(f.group))
}
export const trackCountOf = (list) => list.reduce((n, f) => n + f.tracks.length, 0)
export const FILM_TRACK_COUNT = trackCountOf(films)
export const groupsKey = (groups) => toGroupList(groups).join('+')
// Chỉ chọn Việt Nam → giữ khoá cũ `ngày|FILM` (phim hôm nay & trạng thái "Đã chơi" không đổi so với bản trước)
export const FILM_DAILY_KEY = (groups) => {
  const k = groupsKey(groups)
  return k === 'VN' ? `${todayKey()}|FILM` : `${todayKey()}|FILM|${k}`
}

/**
 * Một lượt chơi = 1 bài OST của 1 phim. Đối tượng này có đủ các trường mà bộ phát nhạc cần
 * (youtubeId, startTime, title, artist, region…) cộng thêm `film` để chấm đáp án.
 */
export const filmRound = (film, trackIndex) => {
  const t = film.tracks[trackIndex]
  return { ...t, id: `${film.id}#${trackIndex}`, kind: 'film', film, altTitle: t.title, region: film.region }
}

export const randomTrack = (film, rnd = Math.random) => filmRound(film, Math.floor(rnd() * film.tracks.length))
/** Bài OST nổi tiếng nhất của phim (dùng cho độ khó Dễ) */
const topTrack = (film) => filmRound(film, film.tracks.reduce((b, t, i) => (t.viewCount > film.tracks[b].viewCount ? i : b), 0))
export const filmViews = (film) => Math.max(...film.tracks.map((t) => t.viewCount))

/** "vnf-001#0" → lượt chơi tương ứng (dùng cho link thách đấu) */
export function filmRoundById(id) {
  const [fid, ti] = String(id).split('#')
  const film = films.find((f) => f.id === fid)
  const i = Number(ti)
  return film && film.tracks[i] ? filmRound(film, i) : null
}

/** Cùng đạo diễn (ô vàng): chỉ cần chung ít nhất 1 người */
export const sameDirector = (a, b) => a.directors.some((d) => b.directors.includes(d))

/**
 * Ván n phim từ các nhóm đã chọn:
 *  - chia đều lần lượt theo nhóm (VN / Nhật người đóng / Nhật anime / Hàn / Trung), giống cách chia khu vực bài hát;
 *  - trong một nhóm, mỗi PHIM có xác suất ngang nhau (phim nhiều OST không bị ra nhiều hơn), bài OST chọn ngẫu nhiên;
 *  - một ván không có 2 phim cùng đạo diễn, tránh các phim vừa gặp (60 phim gần nhất);
 *  - nếu không đủ phim thì nới dần các điều kiện.
 */
export function pickFilmMatch(groups, n = 5, diff = 'normal') {
  const keys = shuffle(toGroupList(groups))
  const recent = new Set(load('dn_frecent', []))
  const picked = []
  const usedDirectors = new Set()
  const free = (f) => !f.directors.some((d) => usedDirectors.has(d))
  const tiers = [(f) => !recent.has(f.id) && free(f), free, () => true]
  for (let i = 0; i < n; i++) {
    let pool = byDifficulty(filmsOfGroup(keys[i % keys.length]), diff, filmViews).filter((f) => !picked.includes(f))
    if (!pool.length) pool = filmsOf(keys).filter((f) => !picked.includes(f))
    let cands = []
    for (const ok of tiers) {
      cands = pool.filter(ok)
      if (cands.length) break
    }
    if (!cands.length) break
    const f = cands[Math.floor(Math.random() * cands.length)]
    picked.push(f)
    f.directors.forEach((d) => usedDirectors.add(d))
  }
  save('dn_frecent', [...picked.map((f) => f.id), ...recent].slice(0, 60))
  return shuffle(picked).map((f) => (diff === 'easy' ? topTrack(f) : randomTrack(f)))
}

/** Ván theo chủ đề: rút n phim trong danh sách cho sẵn (ưu tiên phim chưa gặp gần đây) */
export function pickFilmsFromList(list, n) {
  const recent = new Set(load('dn_frecent', []))
  const fresh = shuffle(list.filter((f) => !recent.has(f.id)))
  const old = shuffle(list.filter((f) => recent.has(f.id)))
  const picked = [...fresh, ...old].slice(0, n)
  save('dn_frecent', [...picked.map((f) => f.id), ...recent].slice(0, 60))
  return shuffle(picked).map((f) => randomTrack(f))
}

/** Phim hôm nay: cố định theo ngày + tổ hợp nhóm đã chọn (ai chọn giống nhau sẽ ra cùng phim, cùng bài OST) */
export function pickFilmDaily(groups) {
  const keys = toGroupList(groups)
  const rnd = mulberry32(hashString(FILM_DAILY_KEY(keys)))
  const pool = filmsOfGroup(keys.length > 1 ? keys[Math.floor(rnd() * keys.length)] : keys[0])
  return randomTrack(pool[Math.floor(rnd() * pool.length)], rnd)
}

/** Gợi ý dần: mở sau lần đoán sai thứ 2 (thể loại), thứ 3 (năm), thứ 4 (đạo diễn) */
export const HINT_FROM = 2
export function filmHints(film) {
  return [
    { label: 'Thể loại', value: film.type },
    { label: 'Năm', value: String(film.year) },
    { label: 'Đạo diễn', value: film.directors.length ? film.directors.join(' & ') : 'Chưa rõ' },
  ]
}
export const hintsShown = (misses) => Math.max(0, Math.min(3, misses - HINT_FROM + 1))

/* ---------- tìm kiếm tên phim ---------- */
const compact = (s) => s.replace(/\s+/g, '')
// Cùng cấu trúc với chỉ mục bài hát (lib/search.js) để dùng chung hàm searchSongs.
// Không đưa tên bài OST, NĂM và ĐẠO DIỄN vào chỉ mục — nếu không người chơi chỉ cần gõ tên bài, gõ năm
// hoặc gõ tên đạo diễn (sau khi gợi ý tương ứng mở ra) là lọc được ngay danh sách phim.
export const filmIndex = films.map((film) => {
  const alts = [...film.altTitles, film.originalTitle ?? ''].join(' ')
  const fields = [film.title, alts, '', ''].map(normalize)
  return { song: film, fields, compactFields: fields.map(compact) }
})
