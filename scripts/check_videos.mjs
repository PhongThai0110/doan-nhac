#!/usr/bin/env node
// Kiểm tra toàn bộ video trong kho (bài hát + nhạc phim) — chạy hằng tuần bằng GitHub Actions
// (.github/workflows/check-videos.yml) hoặc tự chạy: `node scripts/check_videos.mjs video-report.md`
//
// Luôn kiểm tra (không cần khoá): video còn tồn tại và còn cho phép nhúng, qua YouTube oEmbed.
// Có YT_API_KEY (YouTube Data API v3): kiểm tra thêm lượt xem dưới ngưỡng, video riêng tư, bị chặn ở Việt Nam.
// Có SUPABASE_URL + SUPABASE_SERVICE_KEY: kèm danh sách báo lỗi người chơi gửi (bảng reports).
// Kết quả: file Markdown + biến `problems` (số vấn đề) cho bước sau của workflow.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = process.argv[2] || 'video-report.md'
const FAKE = process.env.CHECK_FAKE === '1' // chạy thử không cần mạng
const API_KEY = process.env.YT_API_KEY || ''
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '')
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || ''

const songs = JSON.parse(readFileSync(join(root, 'src/data/songs.json'), 'utf8'))
const films = JSON.parse(readFileSync(join(root, 'src/data/films.json'), 'utf8'))

// Ngưỡng lượt xem (giống README / src/lib/constants.js và scripts/build_films.py)
const SONG_MIN = { VN: 10e6, KR: 50e6, CN: 50e6, JP: 50e6, US: 50e6 }
const FILM_MIN = { VN: 3e6, 'JP-LIVE': 20e6, 'JP-ANIME': 20e6, KR: 20e6, CN: 20e6 }

const items = [
  ...songs.map((s) => ({ id: s.youtubeId, where: `Bài hát · ${s.id}`, name: `${s.title} — ${s.artist}`, min: SONG_MIN[s.region] ?? 0, views: s.viewCount })),
  ...films.flatMap((f) =>
    f.tracks.map((t) => ({ id: t.youtubeId, where: `Phim · ${f.id}`, name: `${f.title} — OST ${t.title}`, min: FILM_MIN[f.group] ?? 0, views: t.viewCount })),
  ),
]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/* ---------- oEmbed: còn tồn tại / cho nhúng ---------- */
async function oembed(id) {
  if (FAKE) return id.startsWith('a') ? 401 : id.startsWith('b') ? 404 : 200
  const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'doan-nhac-video-check' } })
      if (res.status === 429 || res.status >= 500) throw new Error(String(res.status))
      return res.status
    } catch {
      await sleep(1500 * (attempt + 1))
    }
  }
  return 0
}

async function pool(list, n, fn) {
  const results = new Array(list.length)
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < list.length) {
        const k = i++
        results[k] = await fn(list[k])
      }
    }),
  )
  return results
}

/* ---------- YouTube Data API (tuỳ chọn) ---------- */
async function apiDetails(ids) {
  const map = new Map()
  if (!API_KEY || FAKE) return map
  for (let i = 0; i < ids.length; i += 50) {
    const q = new URLSearchParams({ part: 'statistics,status,contentDetails', id: ids.slice(i, i + 50).join(','), key: API_KEY })
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${q}`)
    if (!res.ok) throw new Error(`YouTube API ${res.status}: ${(await res.text()).slice(0, 200)}`)
    const data = await res.json()
    for (const v of data.items ?? []) map.set(v.id, v)
  }
  return map
}

async function openReports() {
  if (!SB_URL || !SB_KEY || FAKE) return null
  const res = await fetch(`${SB_URL}/rest/v1/reports?select=*&status=eq.open&order=created_at.desc&limit=100`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
  })
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return res.json()
}

/* ---------- chạy ---------- */
const unique = [...new Map(items.map((x) => [x.id, x])).values()]
console.log(`Kiểm tra ${unique.length} video…`)
const codes = await pool(unique, 6, (x) => oembed(x.id))
const details = await apiDetails(unique.map((x) => x.id)).catch((e) => {
  console.warn(String(e))
  return new Map()
})
let reportsError = ''
const reports = await openReports().catch((e) => {
  reportsError = String(e?.message ?? e)
  console.warn(`Không đọc được báo lỗi từ Supabase — ${reportsError}`)
  return null
})

const problems = []
unique.forEach((x, i) => {
  const code = codes[i]
  if (code === 401 || code === 403) problems.push({ ...x, issue: 'Bị chặn phát nhúng (game sẽ phải dùng bản nghe thử iTunes)' })
  else if (code === 404 || code === 400) problems.push({ ...x, issue: 'Video đã bị gỡ hoặc chuyển sang riêng tư' })
  else if (code !== 200) problems.push({ ...x, issue: `Không kiểm tra được (mã ${code || 'mạng'}) — thử lại tuần sau`, soft: true })
  const v = details.get(x.id)
  if (v) {
    const views = Number(v.statistics?.viewCount ?? 0)
    if (views && views < x.min) problems.push({ ...x, issue: `Lượt xem ${(views / 1e6).toFixed(1)}M dưới ngưỡng ${x.min / 1e6}M` })
    if (v.status?.privacyStatus && v.status.privacyStatus !== 'public') problems.push({ ...x, issue: `Video ở chế độ ${v.status.privacyStatus}` })
    const blocked = v.contentDetails?.regionRestriction?.blocked ?? []
    const allowed = v.contentDetails?.regionRestriction?.allowed
    if (blocked.includes('VN') || (allowed && !allowed.includes('VN'))) problems.push({ ...x, issue: 'Bị chặn xem tại Việt Nam' })
  } else if (API_KEY && code === 200 && details.size) problems.push({ ...x, issue: 'API không trả về thông tin video' })
})

const hard = problems.filter((p) => !p.soft)
const today = new Date().toISOString().slice(0, 10)
const lines = [
  `## Kiểm tra video ngày ${today}`,
  '',
  `Đã kiểm tra **${unique.length}** video (${songs.length} bài hát, ${films.length} phim). ` +
    (API_KEY ? 'Có kiểm tra lượt xem, quyền riêng tư và chặn theo quốc gia bằng YouTube Data API.' : 'Chưa cài `YT_API_KEY` nên chỉ kiểm tra video còn tồn tại và cho nhúng.'),
  '',
]
if (!problems.length) lines.push('✅ Không phát hiện vấn đề nào.')
else {
  lines.push(`⚠️ **${hard.length}** vấn đề cần xử lý${problems.length > hard.length ? `, ${problems.length - hard.length} video tạm thời không kiểm tra được` : ''}:`, '')
  lines.push('| Ở đâu | Bài / phim | Vấn đề | Video |', '|---|---|---|---|')
  for (const p of problems) lines.push(`| ${p.where} | ${p.name.replace(/\|/g, '/')} | ${p.issue} | [${p.id}](https://www.youtube.com/watch?v=${p.id}) |`)
  lines.push('', 'Cách sửa: tìm video chính thức khác cho bài/phim đó rồi cập nhật `src/data/songs.json` hoặc `scripts/films_*.py` (sau đó chạy `python3 scripts/build_films.py`).')
}
if (reports) {
  lines.push('', `### Báo lỗi từ người chơi (${reports.length} đang mở)`, '')
  if (!reports.length) lines.push('Không có báo lỗi mới.')
  else {
    lines.push('| Ngày | Bài / phim | Lỗi | Ghi chú |', '|---|---|---|---|')
    for (const r of reports)
      lines.push(`| ${r.created_at.slice(0, 10)} | ${(r.title || r.item_id).replace(/\|/g, '/')} (\`${r.item_id}\`) | ${r.reason} | ${(r.note || '').replace(/\n/g, ' ').replace(/\|/g, '/')} |`)
    lines.push('', 'Xử lý xong thì đổi cột `status` của báo lỗi thành `done` trong Supabase → Table Editor → reports.')
  }
} else if (reportsError) {
  lines.push(
    '',
    `### ⚠️ Không đọc được báo lỗi từ người chơi`,
    '',
    `\`${reportsError.replace(/`/g, "'").replace(/\n/g, ' ')}\``,
    '',
    'Kiểm tra secret `SUPABASE_SERVICE_KEY` (khoá service_role dạng `eyJ…`) và quyền `select` của `service_role` trên bảng `reports` (xem `supabase/schema.sql`).',
  )
}
writeFileSync(out, lines.join('\n') + '\n')
const count = hard.length + (reports?.length ?? 0)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `problems=${count}\n`)
console.log(`Xong: ${hard.length} vấn đề video${reports ? `, ${reports.length} báo lỗi` : ''}. Báo cáo: ${out}`)
