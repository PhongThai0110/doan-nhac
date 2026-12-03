import { useEffect, useState } from 'react'
import { challengeUrl, makeChallenge } from '../lib/challenge'
import { shareText } from '../lib/game'
import { getName, setName } from '../lib/online'
import { renderResultImage, shareOrDownload } from '../lib/shareImage'
import { matchImageSpec } from '../lib/shareSpec'
import { IconCopy, IconDownload, IconImage, IconLink, IconSwords } from './icons'
import { Modal, Spinner } from './ui'

/**
 * Bảng chia sẻ cuối ván: ảnh kết quả · link thách đấu · sao chép chữ.
 * `spec` (tuỳ chọn) dùng cho ảnh đặc biệt như bảng điểm chơi nhóm; khi đó không có link thách đấu.
 */
export default function ShareSheet({ open, onClose, kind, mode, rounds, total, label, versus, spec, onToast, defaultTitles }) {
  const [showTitles, setShowTitles] = useState(defaultTitles ?? mode !== 'daily')
  const [img, setImg] = useState(null) // { blob, url, key }
  const [name, setNameState] = useState(getName)
  const [busy, setBusy] = useState('')
  const canChallenge = !spec && rounds.length > 0
  const ready = img && (spec || img.titles === showTitles) ? img : null

  useEffect(() => {
    if (!open) return
    let alive = true
    let objUrl = null
    renderResultImage(spec ?? matchImageSpec({ kind, mode, rounds, total, label, showTitles, versus })).then((blob) => {
      if (!alive || !blob) return
      objUrl = URL.createObjectURL(blob)
      setImg({ blob, url: objUrl, titles: showTitles })
    })
    return () => {
      alive = false
      if (objUrl) {
        URL.revokeObjectURL(objUrl)
        // bỏ ảnh cũ để lần mở lại không hiện <img> trỏ vào URL đã thu hồi
        setImg((cur) => (cur?.url === objUrl ? null : cur))
      }
    }
  }, [open, spec, kind, mode, rounds, total, label, showTitles, versus])

  const done = (msg) => {
    setBusy('')
    if (msg) onToast(msg)
  }

  const shareImage = async () => {
    if (!ready) return
    setBusy('img')
    const r = await shareOrDownload(ready.blob, `doan-${kind === 'film' ? 'phim' : 'nhac'}-${Date.now()}.png`, kind === 'film' ? 'Đoán phim qua OST' : 'Đoán Nhạc')
    done(r === 'downloaded' ? 'Đã tải ảnh về máy' : '')
  }

  const shareChallenge = async () => {
    setName(name)
    const url = challengeUrl(makeChallenge({ kind, rounds, name, label }))
    const score = rounds.reduce((s, r) => s + r.points, 0)
    const text = `${name ? `${name} ` : 'Mình '}được ${score} điểm ở ${rounds.length} ${kind === 'film' ? 'phim' : 'bài'} này. Bạn có hơn được không? 🎧`
    setBusy('link')
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Thách đấu Đoán Nhạc', text, url })
        return done('')
      } catch (e) {
        if (e?.name === 'AbortError') return done('')
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      done('Đã sao chép link thách đấu')
    } catch {
      window.prompt('Sao chép link thách đấu:', url)
      done('')
    }
  }

  const copyText = async () => {
    const text = spec
      ? [spec.title, ...spec.rows.map((r) => `${r.n}. ${r.title} — ${r.right}`), '', spec.url].join('\n')
      : shareText({ rounds, score: rounds.reduce((s, r) => s + r.points, 0), mode, kind })
    try {
      await navigator.clipboard.writeText(text)
      onToast('Đã sao chép kết quả')
    } catch {
      window.prompt('Sao chép kết quả:', text)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Chia sẻ kết quả" wide>
      <div className="mt-4 overflow-hidden rounded-xl border border-white/[.07] bg-night-950/60">
        {ready ? (
          <img src={ready.url} alt="Ảnh kết quả" className="mx-auto max-h-[46vh] w-auto" />
        ) : (
          <div className="flex h-48 items-center justify-center text-ink-muted">
            <Spinner />
          </div>
        )}
      </div>
      {!spec && (
        <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-ink-muted">
          <input type="checkbox" className="h-4 w-4 accent-[#ff5a36]" checked={showTitles} onChange={(e) => setShowTitles(e.target.checked)} />
          Hiện tên {kind === 'film' ? 'phim' : 'bài'} trên ảnh
          <span className="text-ink-faint">(tắt nếu không muốn lộ đáp án)</span>
        </label>
      )}
      <div className="mt-4 grid gap-2">
        <button className="btn-primary w-full" onClick={shareImage} disabled={!ready || busy === 'img'}>
          {navigator.canShare ? <IconImage size={18} /> : <IconDownload size={18} />}
          {navigator.canShare ? 'Chia sẻ ảnh' : 'Tải ảnh về máy'}
        </button>
        {canChallenge && (
          <div className="rounded-xl border border-white/[.08] bg-white/[.03] p-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <IconSwords size={17} className="text-coral" /> Thách bạn bè chơi đúng bộ này
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Bạn bè mở link sẽ nghe đúng {rounds.length} {kind === 'film' ? 'phim' : 'bài'} này theo cùng thứ tự rồi so điểm với bạn.
            </p>
            <div className="mt-2.5 flex gap-2">
              <input
                value={name}
                onChange={(e) => setNameState(e.target.value.slice(0, 24))}
                placeholder="Tên của bạn (tuỳ chọn)"
                aria-label="Tên của bạn"
                className="h-11 min-w-0 flex-1 rounded-lg border border-white/10 bg-night-950/60 px-3 text-sm text-ink placeholder:text-ink-faint focus:border-coral/60 focus:outline-none"
              />
              <button className="btn-light h-11 px-4 text-sm" onClick={shareChallenge} disabled={busy === 'link'}>
                <IconLink size={16} /> Gửi link
              </button>
            </div>
          </div>
        )}
        <button className="btn-ghost w-full" onClick={copyText}>
          <IconCopy size={17} /> Sao chép kết quả dạng chữ
        </button>
      </div>
    </Modal>
  )
}
