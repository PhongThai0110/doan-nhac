import { engine, useEngine } from '../lib/audioEngine'
import { POINTS, STEPS, regionInfo } from '../lib/constants'
import { IconHelp, IconHome, IconMute, IconVolume, IconX } from './icons'

export function Wordmark({ className = '' }) {
  return (
    <span className={`font-extrabold tracking-[-0.03em] text-ink ${className}`}>
      Đoán<span className="text-coral">.</span>Nhạc
    </span>
  )
}

export function TopBar({ center, score, onHome, onHelp }) {
  const { muted } = useEngine()
  return (
    <header className="sticky top-0 z-20 border-b border-white/[.06] bg-night-800/90 backdrop-blur">
      <div className="mx-auto grid h-14 max-w-3xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 sm:px-5">
        <div className="flex items-center gap-1">
          {onHome ? (
            <button className="icon-btn" onClick={onHome} title="Về sảnh" aria-label="Về sảnh">
              <IconHome />
            </button>
          ) : null}
          <Wordmark className="ml-1 hidden text-lg sm:inline" />
        </div>
        <div className="truncate whitespace-nowrap text-sm font-semibold text-ink-muted">{center}</div>
        <div className="flex items-center justify-end gap-1">
          {score != null && (
            <span className="mr-1 whitespace-nowrap text-sm font-bold tabular-nums text-ink sm:mr-2">
              {score} <span className="font-medium text-ink-muted">điểm</span>
            </span>
          )}
          {onHelp && (
            <button className="icon-btn" onClick={onHelp} title="Cách chơi" aria-label="Cách chơi">
              <IconHelp />
            </button>
          )}
          <button
            className="icon-btn"
            onClick={() => engine.setMuted(!muted)}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? <IconMute /> : <IconVolume />}
          </button>
        </div>
      </div>
    </header>
  )
}

export function RegionTag({ song, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-semibold text-ink-muted ${className}`}>
      <span className="rounded-md bg-white/[.08] px-1.5 py-0.5 font-bold text-ink">{regionInfo(song.region).short}</span>
      {song.verifiedViews.replace(' views', '')} lượt xem
    </span>
  )
}

export function Equalizer({ active }) {
  return (
    <span className="inline-flex h-3.5 items-end gap-[3px]" aria-hidden>
      {[0, 0.2, 0.4, 0.1].map((d, i) => (
        <span
          key={i}
          className={`h-full w-[3px] origin-bottom rounded-full bg-coral ${active ? 'animate-eq' : 'scale-y-[.3]'}`}
          style={{ animationDelay: `${d}s` }}
        />
      ))}
    </span>
  )
}

export function Spinner({ className = 'h-6 w-6' }) {
  return <span className={`inline-block animate-spin rounded-full border-[2.5px] border-current border-t-transparent ${className}`} />
}

export function Toast({ text }) {
  if (!text) return null
  return (
    <div
      role="status"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-rise rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-night-800 shadow-lg"
    >
      {text}
    </div>
  )
}

const LEGEND = [
  { color: 'bg-bad', text: 'Sai bài, sai ca sĩ' },
  { color: 'bg-warn', text: 'Đúng ca sĩ nhưng sai bài' },
  { color: 'bg-good', text: 'Đoán đúng' },
  { color: 'bg-white/25', text: 'Bỏ qua' },
]

export function HelpModal({ open, onClose }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cách chơi"
        className="panel relative w-full max-w-sm animate-pop p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="icon-btn absolute right-3 top-3" onClick={onClose} aria-label="Đóng">
          <IconX />
        </button>
        <h2 className="text-xl font-extrabold">Cách chơi</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Nghe một đoạn rất ngắn rồi đoán tên bài. Mỗi lần bỏ qua hoặc đoán sai sẽ được nghe dài hơn — nhưng điểm giảm dần.
        </p>
        <div className="mt-4 grid grid-cols-6 gap-1 text-center text-[11px] font-semibold text-ink-muted">
          {STEPS.map((s, i) => (
            <div key={s} className="rounded-lg bg-white/[.05] py-2">
              <div className="text-ink">{s}s</div>
              <div>{POINTS[i]}</div>
            </div>
          ))}
        </div>
        <ul className="mt-5 space-y-2.5">
          {LEGEND.map((l) => (
            <li key={l.text} className="flex items-center gap-3 text-sm">
              <span className={`h-4 w-4 rounded ${l.color}`} />
              {l.text}
            </li>
          ))}
        </ul>
        <button className="btn-primary mt-6 w-full" onClick={onClose}>
          Bắt đầu thôi
        </button>
      </div>
    </div>
  )
}
