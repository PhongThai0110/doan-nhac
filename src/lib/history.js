// Lịch sử ván đã chơi (để làm trang thống kê) + tổng hợp từ thống kê từng bài/phim có sẵn.
import { REGIONS, STEPS } from './constants'
import { ALL_FILMS, FILM_GROUPS, FILM_STATS_KEY } from './films'
import { ALL_SONGS, getStats, load, mainArtist, save } from './game'

const MATCH_KEY = 'dn_matches'
// Tên ca sĩ chính để hiển thị: "Xesi x Masew x Nhatnguyen" → "Xesi"
const artistName = (a) =>
  a
    .replace(/\(.*?\)/g, '')
    .split(/\s+(?:ft\.?|feat\.?|x|×|&|and|with)\s+|,|×/i)[0]
    .trim()

/** Ghi lại một ván đã xong (tối đa 500 ván gần nhất) */
export function recordMatch({ kind, mode, rounds, total, difficulty }) {
  if (!rounds.length) return
  const list = load(MATCH_KEY, [])
  list.unshift({
    t: Date.now(),
    k: kind,
    m: mode,
    n: total,
    p: rounds.length,
    s: rounds.reduce((a, r) => a + r.points, 0),
    d: difficulty,
  })
  save(MATCH_KEY, list.slice(0, 500))
}
export const getMatches = () => load(MATCH_KEY, [])

const songMap = new Map(ALL_SONGS.map((s) => [s.id, s]))
const filmMap = new Map(ALL_FILMS.map((f) => [f.id, f]))

const sumWins = (d) => d.slice(0, 6).reduce((a, b) => a + b, 0)
const sumPlays = (d) => d.reduce((a, b) => a + b, 0)
const avgSec = (d) => {
  const w = sumWins(d)
  return w ? d.slice(0, 6).reduce((a, c, i) => a + c * STEPS[i], 0) / w : null
}

function addTo(map, key, label, dist) {
  if (!map.has(key)) map.set(key, { key, label, dist: [0, 0, 0, 0, 0, 0, 0] })
  const e = map.get(key)
  dist.forEach((c, i) => (e.dist[i] += c))
}

const finish = (e) => {
  const plays = sumPlays(e.dist)
  const wins = sumWins(e.dist)
  return { ...e, plays, wins, rate: plays ? wins / plays : 0, avg: avgSec(e.dist) }
}

/** Tổng hợp thống kê cho trang "Thống kê của bạn" */
export function buildStats(kind) {
  const isFilm = kind === 'film'
  const stats = getStats(isFilm ? FILM_STATS_KEY : undefined)
  const groups = new Map()
  const people = new Map() // ca sĩ / đạo diễn
  const items = []
  for (const [id, dist] of Object.entries(stats.perSong)) {
    if (isFilm) {
      const f = filmMap.get(id)
      if (!f) continue
      const g = FILM_GROUPS.find((x) => x.key === f.group)
      addTo(groups, f.group, g?.label ?? f.group, dist)
      f.directors.forEach((d) => addTo(people, d, d, dist))
      items.push(finish({ key: id, label: f.title, sub: `${f.year} · ${f.type}`, dist: [...dist] }))
    } else {
      const s = songMap.get(id)
      if (!s) continue
      addTo(groups, s.region, REGIONS.find((r) => r.key === s.region)?.label ?? s.region, dist)
      addTo(people, mainArtist(s.artist), artistName(s.artist), dist)
      items.push(finish({ key: id, label: s.title, sub: s.artist, dist: [...dist] }))
    }
  }
  const matches = getMatches().filter((m) => m.k === kind)
  const full = matches.filter((m) => m.p === m.n && m.m !== 'party')
  const best = {}
  for (const m of full) if (m.m === 'solo' && (!best[m.n] || m.s > best[m.n].s)) best[m.n] = m
  const plays = sumPlays(stats.dist)
  const wins = sumWins(stats.dist)
  return {
    dist: stats.dist,
    plays,
    wins,
    rate: plays ? wins / plays : 0,
    avg: avgSec(stats.dist),
    matches: matches.length,
    best,
    groups: [...groups.values()].map(finish).sort((a, b) => b.plays - a.plays),
    // hay sai nhất: số lần không đoán ra nhiều nhất, rồi tỉ lệ đúng thấp
    hardest: items
      .filter((x) => x.plays - x.wins > 0)
      .sort((a, b) => b.plays - b.wins - (a.plays - a.wins) || a.rate - b.rate)
      .slice(0, 8),
    // giỏi nhất: ít nhất 2 lần gặp, tỉ lệ đúng cao rồi đoán nhanh
    bestPeople: [...people.values()]
      .map(finish)
      .filter((x) => x.plays >= 2 && x.wins > 0)
      .sort((a, b) => b.rate - a.rate || (a.avg ?? 99) - (b.avg ?? 99) || b.plays - a.plays)
      .slice(0, 8),
  }
}
