import { useEffect, useMemo } from 'react'
import { engine, useEngine } from '../lib/audioEngine'
import { REVEAL_LISTEN_SECONDS, STEPS, fmtTime } from '../lib/constants'
import { averageSeconds, getStats } from '../lib/game'
import { normalize } from '../lib/search'
import { IconArrowRight, IconExternal, IconFlag, IconPause, IconPlay, IconShare } from './icons'
import { Equalizer, RegionTag, Spinner } from './ui'

const SQUARE = { correct: 'bg-good', skip: 'bg-white/25', wrong: 'bg-bad', artist: 'bg-warn' }

function Squares({ round }) {
  return (
    <div className="flex items-center justify-center gap-1.5" aria-label="Kết quả từng lượt">
      {STEPS.map((s, i) => {
        const g = round.guesses[i]
        return <span key={s} className={`h-5 w-5 rounded ${g ? SQUARE[g.type] : 'bg-white/[.07]'}`} />
      })}
    </div>
  )
}

function Player({ song }) {
  const a = useEngine()
  const loading = a.status === 'loading'
  const toggle = () => (a.playing ? engine.stop() : engine.playSegment(REVEAL_LISTEN_SECONDS))
  return (
    <div className="panel flex w-full items-center gap-4 p-3">
      <button
        onClick={toggle}
        disabled={a.status === 'error'}
        className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl disabled:opacity-40"
        aria-label={a.playing ? 'Dừng' : 'Nghe lại'}
      >
        <img
          src={a.cover || song.coverUrl}
          alt=""
          className="h-full w-full object-cover"
          onError={(e) => {
            if (e.currentTarget.src !== song.coverUrl) e.currentTarget.src = song.coverUrl
          }}
        />
        <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white transition-colors group-hover:bg-black/50">
          {loading && a.playing ? <Spinner className="h-6 w-6" /> : a.playing ? <IconPause size={26} /> : <IconPlay size={26} className="ml-0.5" />}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold">{song.title}</div>
        <div className="truncate text-sm text-ink-muted">{song.artist}</div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <Equalizer active={a.playing} />
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-coral" style={{ width: `${(Math.min(a.elapsed, REVEAL_LISTEN_SECONDS) / REVEAL_LISTEN_SECONDS) * 100}%` }} />
          </div>
          <span className="text-[11px] tabular-nums text-ink-faint">
            {fmtTime(a.playing ? a.elapsed : 0)} / {fmtTime(REVEAL_LISTEN_SECONDS)}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-ink-faint">
          <span>Nguồn: {a.source === 'itunes' ? 'iTunes preview' : 'YouTube'}</span>
          <a
            href={`https://www.youtube.com/watch?v=${song.youtubeId}&t=${song.startTime}s`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-ink-muted hover:text-ink"
          >
            Xem MV <IconExternal size={12} />
          </a>
        </div>
      </div>
    </div>
  )
}

function Distribution({ dist, current }) {
  const max = Math.max(1, ...dist)
  const labels = [...STEPS.map((s) => `${s}s`), '✕']
  return (
    <div className="space-y-1">
      {dist.map((c, i) => {
        const isCur = i === current
        const color = isCur ? (i === 6 ? 'bg-bad' : 'bg-good') : 'bg-white/[.12]'
        return (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-7 text-right font-semibold tabular-nums text-ink-faint">{labels[i]}</span>
            <div className="h-5 flex-1">
              <div
                className={`flex h-full min-w-[22px] items-center justify-end rounded px-1.5 font-bold tabular-nums transition-[width] duration-500 ${color} ${
                  isCur && i !== 6 ? 'text-night-900' : 'text-ink'
                }`}
                style={{ width: `${(c / max) * 100}%` }}
              >
                {c}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function Reveal({ round, isLast, onNext, onShare, onEnd }) {
  const { song, solvedAt } = round
  // Thống kê RIÊNG cho bài hát này (mọi lần bạn từng gặp bài này, kể cả lần vừa chơi)
  const dist = useMemo(() => getStats().perSong[song.id] ?? [0, 0, 0, 0, 0, 0, 0], [song.id])
  const avg = averageSeconds(dist)
  const plays = dist.reduce((a, b) => a + b, 0)
  const wins = plays - dist[6]

  useEffect(() => {
    engine.playSegment(REVEAL_LISTEN_SECONDS) // tự phát đoạn dài khi công bố đáp án
    return () => engine.stop()
  }, [song])

  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 pb-10 pt-6">
      <Squares round={round} />

      <div className="animate-rise text-center">
        <p className="label">Bài hát là</p>
        <h2 className="mt-2 text-balance text-2xl font-extrabold leading-tight sm:text-[28px]">{song.title}</h2>
        <p className="mt-1 text-ink-muted">{song.artist}</p>
        {song.originalTitle && normalize(song.originalTitle) !== normalize(song.title) && (
          <p className="mt-0.5 text-sm text-ink-faint">{song.originalTitle}</p>
        )}
        <RegionTag song={song} className="mt-3" />
        <p className={`mt-4 text-base font-bold ${solvedAt == null ? 'text-bad' : 'text-good'}`}>
          {solvedAt == null ? 'Lần này chưa đoán ra' : `Đoán đúng sau ${STEPS[solvedAt]} giây · +${round.points} điểm`}
        </p>
      </div>

      <Player song={song} />

      <section className="panel w-full p-4">
        <div className="mb-4 grid grid-cols-3 text-center">
          {[
            ['Đoán ra sau', solvedAt == null ? '✕' : `${STEPS[solvedAt]}s`],
            ['Trung bình bài này', avg == null ? '–' : `${avg.toFixed(1)}s`],
            ['Đoán đúng', `${wins}/${plays}`],
          ].map(([k, v], i) => (
            <div key={k} className={i ? 'border-l border-white/[.07]' : ''}>
              <div className="text-xl font-extrabold tabular-nums">{v}</div>
              <div className="text-[11px] text-ink-faint">{k}</div>
            </div>
          ))}
        </div>
        <p className="mb-2 text-xs font-semibold text-ink-muted">Phân phối lượt đoán của bạn với bài này</p>
        <Distribution dist={dist} current={solvedAt == null ? 6 : solvedAt} />
      </section>

      <div className="grid w-full grid-cols-2 gap-2.5">
        <button className="btn-ghost" onClick={onShare}>
          <IconShare size={18} /> Chia sẻ
        </button>
        <button className="btn-good" onClick={onNext} autoFocus>
          {isLast ? 'Tổng kết' : 'Tiếp'} <IconArrowRight size={18} />
        </button>
      </div>
      {!isLast && (
        <button className="inline-flex items-center gap-2 text-sm font-semibold text-ink-faint hover:text-ink" onClick={onEnd}>
          <IconFlag size={16} /> Kết thúc ván
        </button>
      )}
    </main>
  )
}
