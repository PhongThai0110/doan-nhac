// Thông số ảnh kết quả cho một ván (xem shareImage.js)
import { STEPS } from './constants'

export const siteUrl = () => {
  const { protocol, host, pathname } = window.location
  return /^https?:$/.test(protocol) ? `${host}${pathname}`.replace(/\/$/, '') : ''
}

/** Thông số ảnh cho một ván thường / thách đấu */
export function matchImageSpec({ kind, mode, rounds, total, label, showTitles, versus }) {
  const isFilm = kind === 'film'
  const score = rounds.reduce((s, r) => s + r.points, 0)
  const correct = rounds.filter((r) => r.solvedAt != null)
  const avg = correct.length ? `${(correct.reduce((s, r) => s + STEPS[r.solvedAt], 0) / correct.length).toFixed(1)}s` : '–'
  const unit = isFilm ? 'phim' : 'bài'
  const title =
    mode === 'daily' ? `${isFilm ? 'Phim' : 'Bài'} hôm nay · ${new Date().toLocaleDateString('vi-VN')}` : label ? `${label} · ${total} ${unit}` : `Tổng kết ván · ${total} ${unit}`
  const stats = [
    [`${correct.length}/${total}`, isFilm ? 'Phim đoán đúng' : 'Bài đoán đúng'],
    [avg, 'Thời gian TB'],
  ]
  if (versus) stats.push([`${versus.score}`, `Điểm của ${versus.name || 'bạn kia'}`])
  return {
    kicker: isFilm ? 'Đoán phim' : 'Đoán bài hát',
    title,
    big: String(score),
    bigSub: `điểm · tối đa ${total * 100}`,
    stats,
    rows: rounds.map((r, i) => ({
      n: i + 1,
      title: showTitles ? (r.song.film ? r.song.film.title : r.song.title) : `${isFilm ? 'Phim' : 'Bài'} ${i + 1}`,
      sub: showTitles ? (r.song.film ? `${r.song.film.year} · OST ${r.song.title}` : r.song.artist) : '',
      squares: STEPS.map((_, j) => r.guesses[j]?.type ?? null),
      right: r.solvedAt == null ? '✕' : `${STEPS[r.solvedAt]}s`,
      tone: r.solvedAt == null ? 'bad' : 'good',
    })),
    footer: isFilm ? 'Nghe nhạc phim 1 giây là biết phim gì?' : 'Nghe 1 giây là biết bài gì?',
    url: siteUrl(),
  }
}

