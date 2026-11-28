// Tìm kiếm thông minh: tiếng Việt không dấu, tên gốc (Hán/Hàn/Nhật), phiên âm Romaji/Pinyin/tiếng Anh

export function normalize(str = '') {
  return str
    .toLowerCase()
    .normalize('NFKD') // tách dấu (và chuẩn hoá ký tự full-width của Nhật)
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

const compact = (s) => s.replace(/\s+/g, '')

export function buildIndex(songs) {
  return songs.map((song) => {
    // thứ tự: tên hiển thị, tên gốc (Hán/Hàn/Nhật), tên phụ (Hán Việt/Pinyin/Romaji/English), ca sĩ
    const fields = [song.title, song.originalTitle ?? '', song.altTitle, `${song.artist} ${song.artistAlt ?? ''}`].map(normalize)
    return { song, fields, compactFields: fields.map(compact) }
  })
}

/** Trả về tối đa `limit` bài phù hợp nhất với từ khóa */
export function searchSongs(index, query, limit = 8) {
  const q = normalize(query)
  if (!q) return []
  const qc = compact(q)
  const words = q.split(' ')
  const scored = []
  for (const entry of index) {
    let score = 0
    entry.fields.forEach((f, i) => {
      const weight = i === 3 ? 0.8 : 1 // ưu tiên tên bài hơn tên ca sĩ
      if (!f) return
      if (f === q) score = Math.max(score, 100 * weight)
      else if (f.startsWith(q)) score = Math.max(score, 80 * weight)
      else if (f.split(' ').some((w) => w.startsWith(q))) score = Math.max(score, 65 * weight)
      else if (f.includes(q)) score = Math.max(score, 50 * weight)
      else if (qc.length >= 2 && entry.compactFields[i].includes(qc)) score = Math.max(score, 40 * weight)
    })
    if (!score && words.length > 1) {
      // mọi từ khoá đều xuất hiện ở đâu đó (vd: "son tung lac troi")
      const all = entry.fields.join(' ')
      const allCompact = compact(all)
      if (words.every((w) => all.includes(w))) score = 35
      else if (words.every((w) => allCompact.includes(w))) score = 30 // "sontung lactroi"
    }
    if (score) scored.push({ song: entry.song, score })
  }
  scored.sort((a, b) => b.score - a.score || a.song.title.localeCompare(b.song.title))
  return scored.slice(0, limit).map((s) => s.song)
}
