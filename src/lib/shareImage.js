// Vẽ ảnh kết quả (PNG 1080px) bằng canvas để đăng Facebook/Zalo/Instagram.
// Không vẽ ảnh bìa YouTube vì ảnh khác nguồn sẽ "làm bẩn" canvas và không xuất được PNG.
const C = {
  bg: '#160b28',
  panel: '#1e1136',
  line: 'rgba(255,255,255,0.08)',
  ink: '#f3eefb',
  muted: '#a597bf',
  faint: '#6f6290',
  coral: '#ff5a36',
  good: '#3fcf7a',
  warn: '#f2c23c',
  bad: '#ff4d5e',
  skip: 'rgba(255,255,255,0.28)',
  empty: 'rgba(255,255,255,0.08)',
}
const SQ = { correct: C.good, wrong: C.bad, artist: C.warn, skip: C.skip }
const FONT = '"Be Vietnam Pro", system-ui, "Segoe UI", Roboto, sans-serif'
const W = 1080
const PAD = 72

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fit(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

function font(ctx, weight, size) {
  ctx.font = `${weight} ${size}px ${FONT}`
}

/**
 * spec = {
 *   kicker: 'ĐOÁN PHIM', title: 'Tổng kết ván · 10 phim',
 *   big: '420', bigSub: 'điểm · tối đa 1000',
 *   stats: [['7/10', 'Đoán đúng'], ['3.4s', 'Thời gian TB']],
 *   rows: [{ n: 1, title, sub, squares: ['wrong','correct',null...], right: '2s', tone: 'good'|'bad'|'ink' }],
 *   footer: 'Nghe 1 giây là biết bài gì?', url: 'phongthai0110.github.io/doan-nhac'
 * }
 */
export async function renderResultImage(spec) {
  try {
    await Promise.all([800, 700, 500].map((w) => document.fonts?.load(`${w} 40px "Be Vietnam Pro"`)))
  } catch {
    /* dùng font hệ thống */
  }
  const rows = spec.rows.slice(0, 12)
  const ROW_H = 112
  const H = 600 + (spec.stats?.length ? 150 : 0) + rows.length * ROW_H + 200
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const ctx = cv.getContext('2d')
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = C.bg
  ctx.fillRect(0, 0, W, H)
  // dải màu trang trí phía trên
  ctx.fillStyle = C.coral
  ctx.fillRect(0, 0, W, 10)

  // wordmark
  let y = 130
  font(ctx, 800, 56)
  ctx.fillStyle = C.ink
  ctx.fillText('Đoán', PAD, y)
  let x = PAD + ctx.measureText('Đoán').width
  ctx.fillStyle = C.coral
  ctx.fillText('.', x, y)
  x += ctx.measureText('.').width
  ctx.fillStyle = C.ink
  ctx.fillText('Nhạc', x, y)
  if (spec.kicker) {
    font(ctx, 700, 26)
    ctx.fillStyle = C.faint
    ctx.textAlign = 'right'
    ctx.fillText(spec.kicker.toUpperCase(), W - PAD, y - 8)
    ctx.textAlign = 'left'
  }

  // tiêu đề + điểm lớn
  y += 100
  font(ctx, 700, 38)
  ctx.fillStyle = C.muted
  ctx.textAlign = 'center'
  ctx.fillText(fit(ctx, spec.title, W - PAD * 2), W / 2, y)
  y += 190
  font(ctx, 800, 180)
  ctx.fillStyle = C.ink
  ctx.fillText(fit(ctx, spec.big, W - PAD * 2), W / 2, y)
  y += 64
  font(ctx, 500, 34)
  ctx.fillStyle = C.muted
  ctx.fillText(spec.bigSub ?? '', W / 2, y)
  ctx.textAlign = 'left'

  // ô thống kê
  if (spec.stats?.length) {
    y += 46
    const n = spec.stats.length
    const bw = (W - PAD * 2 - (n - 1) * 20) / n
    spec.stats.forEach(([v, k], i) => {
      const bx = PAD + i * (bw + 20)
      ctx.fillStyle = C.panel
      roundRect(ctx, bx, y, bw, 120, 24)
      ctx.fill()
      ctx.textAlign = 'center'
      font(ctx, 800, 46)
      ctx.fillStyle = C.ink
      ctx.fillText(fit(ctx, v, bw - 30), bx + bw / 2, y + 62)
      font(ctx, 500, 24)
      ctx.fillStyle = C.faint
      ctx.fillText(k, bx + bw / 2, y + 100)
      ctx.textAlign = 'left'
    })
    y += 120
  }

  // các dòng
  y += 40
  rows.forEach((r) => {
    ctx.fillStyle = C.panel
    roundRect(ctx, PAD, y, W - PAD * 2, ROW_H - 16, 22)
    ctx.fill()
    const cy = y + (ROW_H - 16) / 2
    font(ctx, 700, 28)
    ctx.fillStyle = C.faint
    ctx.fillText(String(r.n), PAD + 28, cy + 10)
    const textX = PAD + 80
    const sqW = 30
    const sqGap = 8
    const sqTotal = r.squares ? 6 * sqW + 5 * sqGap : 0
    const rightW = 120
    const textMax = W - PAD - textX - sqTotal - rightW - 40
    font(ctx, 700, 32)
    ctx.fillStyle = C.ink
    ctx.fillText(fit(ctx, r.title, textMax), textX, r.sub ? cy - 4 : cy + 11)
    if (r.sub) {
      font(ctx, 500, 24)
      ctx.fillStyle = C.muted
      ctx.fillText(fit(ctx, r.sub, textMax), textX, cy + 30)
    }
    if (r.squares) {
      let sx = W - PAD - rightW - 24 - sqTotal
      r.squares.forEach((t) => {
        ctx.fillStyle = t ? SQ[t] : C.empty
        roundRect(ctx, sx, cy - sqW / 2, sqW, sqW, 7)
        ctx.fill()
        sx += sqW + sqGap
      })
    }
    font(ctx, 800, 34)
    ctx.fillStyle = r.tone === 'good' ? C.good : r.tone === 'bad' ? C.bad : C.ink
    ctx.textAlign = 'right'
    ctx.fillText(r.right ?? '', W - PAD - 26, cy + 12)
    ctx.textAlign = 'left'
    y += ROW_H
  })

  // chân trang
  y += 40
  ctx.strokeStyle = C.line
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(PAD, y)
  ctx.lineTo(W - PAD, y)
  ctx.stroke()
  y += 64
  font(ctx, 700, 32)
  ctx.fillStyle = C.ink
  ctx.fillText(spec.footer ?? '', PAD, y)
  if (spec.url) {
    font(ctx, 600, 28)
    ctx.fillStyle = C.coral
    ctx.textAlign = 'right'
    ctx.fillText(fit(ctx, spec.url, 520), W - PAD, y)
    ctx.textAlign = 'left'
  }

  return new Promise((resolve) => cv.toBlob((b) => resolve(b), 'image/png'))
}

/** Chia sẻ ảnh bằng bảng chia sẻ của điện thoại; nếu trình duyệt không hỗ trợ thì tải về máy */
export async function shareOrDownload(blob, filename, text) {
  const file = new File([blob], filename, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}
