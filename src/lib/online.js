// Bảng xếp hạng online + báo lỗi, dùng Supabase qua REST (không cần thêm thư viện).
// Bật bằng 2 biến môi trường lúc build (xem README, mục "Bảng xếp hạng online"):
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_ANON_KEY=eyJ...   (khoá "anon public", được phép lộ ra trình duyệt)
// Chưa cấu hình → ONLINE = false: ẩn bảng xếp hạng, báo lỗi chuyển sang mở GitHub Issue.
import { load, save } from './game'

const BASE = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
export const ONLINE = Boolean(BASE && KEY)
export const REPORT_REPO = import.meta.env.VITE_REPORT_REPO || 'PhongThai0110/doan-nhac'

async function rest(path, { method = 'GET', body, prefer } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 9000)
  try {
    const res = await fetch(`${BASE}/rest/v1/${path}`, {
      method,
      signal: ctrl.signal,
      headers: {
        apikey: KEY,
        Authorization: `Bearer ${KEY}`,
        'Content-Type': 'application/json',
        ...(prefer ? { Prefer: prefer } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
    // return=minimal trả 201 với thân rỗng → không gọi res.json() trên chuỗi rỗng
    const text = await res.text()
    return text ? JSON.parse(text) : null
  } finally {
    clearTimeout(timer)
  }
}

/** Ngày theo giờ Việt Nam (khớp với cột `day` mặc định trên máy chủ) */
export function vnDay(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(d)
}

export const getName = () => load('dn_name', '')
export const setName = (n) => save('dn_name', n.trim().slice(0, 24))

/** Gửi điểm: trả về hàng vừa tạo (có id) */
export async function submitScore({ name, kind, mode, pool, rounds, score, results, difficulty }) {
  const rows = await rest('scores', {
    method: 'POST',
    prefer: 'return=representation',
    body: { name: name.trim().slice(0, 24), kind, mode, pool, rounds, score, results, difficulty },
  })
  return rows?.[0] ?? null
}

/**
 * Lấy bảng xếp hạng.
 *  - mode 'daily': theo ngày (giờ VN) + đúng tổ hợp khu vực/nhóm phim (vì mỗi tổ hợp có một bài/phim hôm nay riêng)
 *  - mode 'solo' : 7 ngày gần nhất, cùng số bài mỗi ván
 */
export async function topScores({ kind, mode, pool, rounds, limit = 20 }) {
  const q = new URLSearchParams({
    select: 'id,name,kind,mode,score,rounds,results,pool,difficulty,day,created_at',
    kind: `eq.${kind}`,
    mode: `eq.${mode}`,
    order: 'score.desc,created_at.asc',
    limit: String(limit),
  })
  if (mode === 'daily') {
    q.set('day', `eq.${vnDay()}`)
    q.set('pool', `eq.${pool}`)
  } else {
    q.set('rounds', `eq.${rounds}`)
    q.set('created_at', `gte.${new Date(Date.now() - 7 * 864e5).toISOString()}`)
  }
  return rest(`scores?${q}`)
}

/** Số người có điểm cao hơn (để biết hạng của mình) */
export async function rankOf(row) {
  const q = new URLSearchParams({ select: 'id', kind: `eq.${row.kind}`, mode: `eq.${row.mode}`, score: `gt.${row.score}` })
  if (row.mode === 'daily') {
    q.set('day', `eq.${row.day}`)
    q.set('pool', `eq.${row.pool}`)
  } else {
    q.set('rounds', `eq.${row.rounds}`)
    q.set('created_at', `gte.${new Date(Date.now() - 7 * 864e5).toISOString()}`)
  }
  const list = await rest(`scores?${q}`)
  return (list?.length ?? 0) + 1
}

export const REPORT_REASONS = [
  { key: 'no_play', label: 'Không phát được / video lỗi' },
  { key: 'wrong_clip', label: 'Đoạn nhạc không đúng bài' },
  { key: 'wrong_info', label: 'Đáp án hoặc thông tin sai' },
  { key: 'other', label: 'Lỗi khác' },
]

export function githubIssueUrl({ title, body }) {
  const q = new URLSearchParams({ title, body, labels: 'bao-loi' })
  return `https://github.com/${REPORT_REPO}/issues/new?${q}`
}

/** Gửi báo lỗi. Có Supabase → lưu vào bảng reports; không có → mở trang tạo GitHub Issue điền sẵn */
export async function sendReport({ kind, item, reason, note }) {
  const reasonLabel = REPORT_REASONS.find((r) => r.key === reason)?.label ?? reason
  const name = item.film ? `${item.film.title} — OST ${item.title}` : `${item.title} — ${item.artist}`
  if (ONLINE) {
    await rest('reports', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        kind,
        item_id: item.id,
        youtube_id: item.youtubeId,
        title: name.slice(0, 200),
        reason,
        note: (note || '').slice(0, 500),
      },
    })
    return 'sent'
  }
  const body = [
    `**${kind === 'film' ? 'Phim' : 'Bài'}:** ${name}`,
    `**Mã:** \`${item.id}\``,
    `**Video:** https://www.youtube.com/watch?v=${item.youtubeId}&t=${item.startTime}s`,
    `**Lỗi:** ${reasonLabel}`,
    note ? `**Ghi chú:** ${note}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  window.open(githubIssueUrl({ title: `[Báo lỗi] ${name}`.slice(0, 120), body }), '_blank', 'noopener')
  return 'github'
}
