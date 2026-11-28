import { STEPS, regionInfo } from '../lib/constants'
import { IconHome, IconRotate, IconShare } from './icons'

const SQUARE = { correct: 'bg-good', skip: 'bg-white/25', wrong: 'bg-bad', artist: 'bg-warn' }

export default function Summary({ rounds, total, mode, onAgain, onLobby, onShare }) {
  const score = rounds.reduce((s, r) => s + r.points, 0)
  const correct = rounds.filter((r) => r.solvedAt != null).length
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 pb-12 pt-8">
      <section className="w-full animate-rise text-center">
        <p className="label">{mode === 'daily' ? 'Bài hôm nay' : 'Tổng kết ván'}</p>
        <div className="mt-3 text-7xl font-extrabold tabular-nums tracking-tight">{score}</div>
        <p className="mt-1 text-ink-muted">điểm trên tối đa {total * 100}</p>
        <div className="mx-auto mt-5 grid max-w-xs grid-cols-2 rounded-xl border border-white/[.07]">
          <div className="py-3">
            <div className="text-xl font-extrabold tabular-nums">
              {correct}/{total}
            </div>
            <div className="text-[11px] text-ink-faint">Bài đoán đúng</div>
          </div>
          <div className="border-l border-white/[.07] py-3">
            <div className="text-xl font-extrabold tabular-nums">
              {correct ? `${(rounds.filter((r) => r.solvedAt != null).reduce((s, r) => s + STEPS[r.solvedAt], 0) / correct).toFixed(1)}s` : '–'}
            </div>
            <div className="text-[11px] text-ink-faint">Thời gian TB</div>
          </div>
        </div>
      </section>

      <ol className="flex w-full flex-col gap-2">
        {rounds.map((r, i) => (
          <li key={r.song.id} className="panel flex items-center gap-3 p-2.5">
            <img src={r.song.coverUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold">
                <span className="mr-1.5 text-ink-faint">{i + 1}.</span>
                {r.song.title}
              </div>
              <div className="truncate text-xs text-ink-muted">
                {r.song.artist} · {regionInfo(r.song.region).short}
              </div>
              <div className="mt-1.5 flex gap-1">
                {STEPS.map((s, j) => (
                  <span key={s} className={`h-2 w-4 rounded-sm ${r.guesses[j] ? SQUARE[r.guesses[j].type] : 'bg-white/[.07]'}`} />
                ))}
              </div>
            </div>
            <div className="text-right">
              <div className={`text-sm font-extrabold ${r.solvedAt == null ? 'text-bad' : 'text-good'}`}>
                {r.solvedAt == null ? '✕' : `${STEPS[r.solvedAt]}s`}
              </div>
              <div className="text-xs tabular-nums text-ink-muted">+{r.points}</div>
            </div>
          </li>
        ))}
        {rounds.length < total &&
          Array.from({ length: total - rounds.length }, (_, i) => (
            <li key={`empty${i}`} className="rounded-2xl border border-dashed border-white/10 p-3 text-center text-xs text-ink-faint">
              Bài {rounds.length + i + 1} — chưa chơi
            </li>
          ))}
      </ol>

      <div className="grid w-full grid-cols-2 gap-2.5">
        <button className="btn-ghost" onClick={onShare} disabled={!rounds.length}>
          <IconShare size={18} /> Chia sẻ
        </button>
        <button className="btn-primary" onClick={onAgain}>
          <IconRotate size={18} /> Chơi ván mới
        </button>
      </div>
      <button className="inline-flex items-center gap-2 text-sm font-semibold text-ink-faint hover:text-ink" onClick={onLobby}>
        <IconHome size={16} /> Về sảnh
      </button>
    </main>
  )
}
