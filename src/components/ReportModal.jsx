import { useState } from 'react'
import { ONLINE, REPORT_REASONS, sendReport } from '../lib/online'
import { load, save } from '../lib/game'
import { Modal, Spinner } from './ui'

/** Báo lỗi một bài / một phim */
export default function ReportModal({ open, onClose, kind, item, onToast }) {
  const [reason, setReason] = useState('no_play')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isFilm = kind === 'film'

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      const r = await sendReport({ kind, item, reason, note })
      const sent = load('dn_reported', [])
      save('dn_reported', [item.id, ...sent.filter((x) => x !== item.id)].slice(0, 200))
      onToast(r === 'sent' ? 'Đã gửi báo lỗi, cảm ơn bạn!' : 'Đã mở trang báo lỗi trên GitHub')
      setNote('')
      onClose()
    } catch {
      setError('Gửi không thành công, thử lại sau nhé.')
    } finally {
      setBusy(false)
    }
  }

  if (!item) return null
  return (
    <Modal open={open} onClose={onClose} title={isFilm ? 'Báo lỗi phim này' : 'Báo lỗi bài này'}>
      <p className="mt-1 truncate text-sm text-ink-muted">{isFilm ? `${item.film.title} · OST ${item.title}` : `${item.title} · ${item.artist}`}</p>
      <fieldset className="mt-4 grid gap-1.5">
        <legend className="sr-only">Loại lỗi</legend>
        {REPORT_REASONS.map((r) => (
          <label
            key={r.key}
            className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm ${
              reason === r.key ? 'border-coral/60 bg-coral/[.08]' : 'border-white/[.08] hover:border-white/20'
            }`}
          >
            <input type="radio" name="reason" value={r.key} checked={reason === r.key} onChange={() => setReason(r.key)} className="accent-[#ff5a36]" />
            {r.label}
          </label>
        ))}
      </fieldset>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value.slice(0, 500))}
        rows={3}
        placeholder="Mô tả thêm (tuỳ chọn), vd. đoạn nhạc là bài khác, tên phim đúng là…"
        aria-label="Mô tả thêm"
        className="mt-3 w-full resize-none rounded-lg border border-white/10 bg-night-950/60 p-3 text-sm text-ink placeholder:text-ink-faint focus:border-coral/60 focus:outline-none"
      />
      {error && <p className="mt-2 text-xs text-bad">{error}</p>}
      <button className="btn-primary mt-4 w-full" onClick={submit} disabled={busy}>
        {busy ? <Spinner className="h-5 w-5" /> : ONLINE ? 'Gửi báo lỗi' : 'Mở trang báo lỗi (GitHub)'}
      </button>
      {!ONLINE && <p className="mt-2 text-center text-[11px] text-ink-faint">Cần tài khoản GitHub để gửi.</p>}
    </Modal>
  )
}
