// Chơi theo chủ đề: bộ có sẵn (theo ca sĩ / đạo diễn / thể loại phim) + tự chọn nghệ sĩ.
import { ALL_FILMS } from './films'
import { ALL_SONGS, mainArtist } from './game'
import { REGIONS } from './constants'
import { normalize } from './search'

const regionShort = (key) => REGIONS.find((r) => r.key === key)?.short ?? key

/* ---------- bài hát ---------- */
// Gom bài theo ca sĩ chính (bỏ feat.). Tên hiển thị lấy từ bài đầu tiên của ca sĩ đó.
const byArtist = new Map()
for (const s of ALL_SONGS) {
  const key = mainArtist(s.artist)
  if (!byArtist.has(key)) {
    const display = s.artist
      .replace(/\(.*?\)/g, '')
      .split(/\s+(?:ft\.?|feat\.?|x|×|&|and|with)\s+|,|×/i)[0]
      .trim()
    byArtist.set(key, { key, name: display, region: s.region, songs: [] })
  }
  byArtist.get(key).songs.push(s)
}

/** Mọi ca sĩ (để tự chọn), nhiều bài trước */
export const ARTISTS = [...byArtist.values()].sort((a, b) => b.songs.length - a.songs.length || a.name.localeCompare(b.name))

export const searchArtists = (q) => {
  const n = normalize(q)
  if (!n) return ARTISTS.slice(0, 24)
  return ARTISTS.filter((a) => normalize(a.name).includes(n)).slice(0, 40)
}

/** Bộ có sẵn: ca sĩ có từ 6 bài trở lên */
export const SONG_THEMES = ARTISTS.filter((a) => a.songs.length >= 6).map((a) => ({
  id: `artist:${a.key}`,
  label: a.name,
  sub: `${regionShort(a.region)} · ${a.songs.length} bài`,
  items: a.songs,
}))

export const songsOfArtists = (keys) => keys.flatMap((k) => byArtist.get(k)?.songs ?? [])

/* ---------- phim ---------- */
const TYPE_THEMES = [
  ['Anime điện ảnh', (f) => f.type === 'Anime điện ảnh'],
  ['Anime truyền hình', (f) => f.type === 'Anime truyền hình'],
  ['Drama Hàn', (f) => f.group === 'KR' && f.type === 'Truyền hình'],
  ['Drama Nhật', (f) => f.group === 'JP-LIVE' && f.type === 'Truyền hình'],
  ['Phim chiếu rạp Việt', (f) => f.group === 'VN' && f.type === 'Điện ảnh'],
  ['Phim bộ & web drama Việt', (f) => f.group === 'VN' && f.type !== 'Điện ảnh'],
  ['Phim Hoa ngữ chiếu rạp', (f) => f.group === 'CN' && f.type === 'Điện ảnh'],
  ['Phim bộ Hoa ngữ', (f) => f.group === 'CN' && f.type === 'Truyền hình'],
  ['Phim chiếu rạp Nhật', (f) => f.group === 'JP-LIVE' && f.type === 'Điện ảnh'],
].map(([label, ok]) => {
  const items = ALL_FILMS.filter(ok)
  return { id: `type:${label}`, label, sub: `${items.length} phim`, items }
})

const directorCount = new Map()
for (const f of ALL_FILMS) for (const d of f.directors) directorCount.set(d, (directorCount.get(d) ?? 0) + 1)
const DIRECTOR_THEMES = [...directorCount.entries()]
  .filter(([d, n]) => n >= 3 && !d.startsWith('Ê-kíp'))
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  .map(([d, n]) => ({
    id: `director:${d}`,
    label: d,
    sub: `Đạo diễn · ${n} phim`,
    items: ALL_FILMS.filter((f) => f.directors.includes(d)),
  }))

export const FILM_THEMES = { types: TYPE_THEMES, directors: DIRECTOR_THEMES }

export const findTheme = (id) =>
  [...SONG_THEMES, ...TYPE_THEMES, ...DIRECTOR_THEMES].find((t) => t.id === id) ?? null
