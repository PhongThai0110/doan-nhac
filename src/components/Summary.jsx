import { useMemo, useState } from 'react'
import { STEPS, regionInfo } from '../lib/constants'
import { ONLINE } from '../lib/online'
import { IconHome, IconRotate, IconShare, IconSwords, IconTrophy } from './icons'
import { SubmitScore } from './Leaderboard'
import ShareSheet from './ShareSheet'
import { siteUrl } from '../lib/shareSpec'

const SQUARE = { correct: 'bg-good', skip: 'bg-white/25', wrong: 'bg-bad', artist: 'bg-warn' }
const MEDAL = ['🥇', '🥈', '🥉', '4']

const avgOf = (list) => {
  const c = list.filter((r) => r.solvedAt != null)
  return c.length ? c.reduce((s, r) => s + STEPS[r.solvedAt], 0) / c.length : null
}

function RoundRow({ r, i, them, player }) {
  return (
    <li className="panel flex items-center gap-3 p-2.5">
      <img src={r.song.coverUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-bold">
          <span className="mr-1.5 text-ink-faint">{i + 1}.</span>
          {r.song.film ? r.song.film.title : r.song.title}
        </div>
        <div className="truncate text-xs text-ink-muted">
          {player && <span className="mr-1 rounded bg-white/[.08] px-1 font-bold text-ink">{player}</span>}
          {r.song.film ? `${r.song.film.year} · OST ${r.song.title}` : `${r.song.artist} · ${regionInfo(r.song.region).short}`}
        </div>
        <div className="mt-1.5 flex gap-1">
          {STEPS.map((s, j) => (
            <span key={s} className={`h-2 w-4 rounded-sm ${r.guesses[j] ? SQUARE[r.guesses[j].type] : 'bg-white/[.07]'}`} />
          ))}
        </div>
      </div>
      <div className="text-right">
        <div className={`text-sm font-extrabold ${r.solvedAt == null ? 'text-bad' : 'text-good'}`}>{r.solvedAt == null ? '✕' : `${STEPS[r.solvedAt]}s`}</div>
        <div className="text-xs tabular-nums text-ink-muted">+{r.points}</div>
        {them !== undefined && (
          <div className="mt-0.5 text-[11px] tabular-nums text-ink-faint" title="Kết quả người thách đấu">
            đối thủ {them == null ? '✕' : `${STEPS[them]}s`}
          </div>
        )}
      </div>
    </li>
  )
}

/** Bảng điểm chơi nhóm */
function PartyBoard({ standings }) {
  return (
    <ol className="grid w-full gap-2">
      {standings.map((p, i) => (
        <li
          key={p.pi}
          className={`flex items-center gap-3 rounded-2xl border p-3.5 ${i === 0 ? 'border-warn/40 bg-warn/[.08]' : 'border-white/[.07] bg-night-700'}`}
        >
          <span className="w-8 text-center text-2xl">{MEDAL[i]}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-extrabold">{p.name}</div>
            <div className="text-xs text-ink-muted">
              Đúng {p.correct}/{p.turns} · TB {p.avg == null ? '–' : `${p.avg.toFixed(1)}s`}
            </div>
          </div>
          <span className="text-2xl font-extrabold tabular-nums">{p.score}</span>
        </li>
      ))}
    </ol>
  )
}

export default function Summary({ rounds, session, onAgain, onLobby, onToast, poolKey, difficulty }) {
  const { kind, mode, total, players, challenge, label } = session
  const isFilm = kind === 'film'
  const [sharing, setSharing] = useState(false)
  const score = rounds.reduce((s, r) => s + r.points, 0)
  const correct = rounds.filter((r) => r.solvedAt != null).length
  const avg = avgOf(rounds)

  const standings = useMemo(() => {
    if (!players) return null
    return players
      .map((name, pi) => {
        const mine = rounds.filter((r) => r.player === pi)
        return { pi, name, score: mine.reduce((s, r) => s + r.points, 0), correct: mine.filter((r) => r.solvedAt != null).length, turns: mine.length, avg: avgOf(mine) }
      })
      .sort((a, b) => b.score - a.score || b.correct - a.correct)
  }, [players, rounds])

  // Thách đấu: chỉ so trên những lượt bạn đã chơi
  const versus = useMemo(() => {
    if (!challenge) return null
    const POINTS = [100, 80, 60, 40, 25, 15]
    const theirs = challenge.results.slice(0, rounds.length).reduce((s, r) => s + (r == null ? 0 : POINTS[r]), 0)
    return { name: challenge.name, score: theirs, full: challenge.score }
  }, [challenge, rounds.length])

  const partySpec = useMemo(
    () =>
      standings && {
        kicker: isFilm ? 'Đoán phim · chơi nhóm' : 'Đoán bài hát · chơi nhóm',
        title: `Chơi nhóm · ${rounds.length} lượt`,
        big: standings[0]?.name ?? '',
        bigSub: `vô địch với ${standings[0]?.score ?? 0} điểm`,
        stats: [],
        rows: standings.map((p, i) => ({ n: i + 1, title: p.name, sub: `Đúng ${p.correct}/${p.turns}`, right: String(p.score), tone: i === 0 ? 'good' : 'ink' })),
        footer: isFilm ? 'Nghe nhạc phim 1 giây là biết phim gì?' : 'Nghe 1 giây là biết bài gì?',
        url: siteUrl(),
      },
    [standings, isFilm, rounds.length],
  )

  const complete = rounds.length === total
  const canSubmit = ONLINE && complete && (mode === 'solo' || mode === 'daily')
  const heading =
    mode === 'daily' ? (isFilm ? 'Phim hôm nay' : 'Bài hôm nay') : mode === 'party' ? 'Kết quả chơi nhóm' : mode === 'challenge' ? 'Kết quả thách đấu' : label ? `Chủ đề: ${label}` : 'Tổng kết ván'

  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 pb-12 pt-8">
      <section className="w-full animate-rise text-center">
        <p className="label">{heading}</p>
        {standings ? (
          <div className="mt-4">
            <PartyBoard standings={standings} />
          </div>
        ) : (
          <>
            <div className="mt-3 text-7xl font-extrabold tabular-nums tracking-tight">{score}</div>
            <p className="mt-1 text-ink-muted">điểm trên tối đa {total * 100}</p>
            {versus && (
              <div
                className={`mx-auto mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
                  score > versus.score ? 'bg-good/15 text-good' : score < versus.score ? 'bg-bad/15 text-bad' : 'bg-white/[.08] text-ink'
                }`}
              >
                <IconSwords size={17} />
                {score > versus.score ? 'Bạn thắng' : score < versus.score ? 'Bạn thua' : 'Hoà'} · {score} – {versus.score} {versus.name || 'đối thủ'}
              </div>
            )}
            <div className="mx-auto mt-5 grid max-w-xs grid-cols-2 rounded-xl border border-white/[.07]">
              <div className="py-3">
                <div className="text-xl font-extrabold tabular-nums">
                  {correct}/{total}
                </div>
                <div className="text-[11px] text-ink-faint">{isFilm ? 'Phim đoán đúng' : 'Bài đoán đúng'}</div>
              </div>
              <div className="border-l border-white/[.07] py-3">
                <div className="text-xl font-extrabold tabular-nums">{avg == null ? '–' : `${avg.toFixed(1)}s`}</div>
                <div className="text-[11px] text-ink-faint">Thời gian TB</div>
              </div>
            </div>
          </>
        )}
      </section>

      {canSubmit && <SubmitScore kind={kind} mode={mode} pool={poolKey} rounds={rounds} total={total} difficulty={mode === 'daily' ? 'normal' : difficulty} />}

      <ol className="flex w-full flex-col gap-2">
        {rounds.map((r, i) => (
          <RoundRow key={`${r.song.id}-${i}`} r={r} i={i} them={challenge ? challenge.results[i] ?? null : undefined} player={players ? players[r.player] : null} />
        ))}
        {rounds.length < total &&
          Array.from({ length: total - rounds.length }, (_, i) => (
            <li key={`empty${i}`} className="rounded-2xl border border-dashed border-white/10 p-3 text-center text-xs text-ink-faint">
              {isFilm ? 'Phim' : 'Bài'} {rounds.length + i + 1} — chưa chơi
            </li>
          ))}
      </ol>

      <div className="grid w-full grid-cols-2 gap-2.5">
        <button className="btn-ghost" onClick={() => setSharing(true)} disabled={!rounds.length}>
          {players ? <IconTrophy size={18} /> : <IconShare size={18} />} {players ? 'Chia sẻ bảng điểm' : 'Chia sẻ'}
        </button>
        <button className="btn-primary" onClick={onAgain}>
          <IconRotate size={18} /> {players ? 'Chơi lại' : 'Chơi ván mới'}
        </button>
      </div>
      <button className="inline-flex items-center gap-2 text-sm font-semibold text-ink-faint hover:text-ink" onClick={onLobby}>
        <IconHome size={16} /> Về sảnh
      </button>

      <ShareSheet
        open={sharing}
        onClose={() => setSharing(false)}
        kind={kind}
        mode={mode}
        rounds={rounds}
        total={total}
        label={label}
        versus={versus}
        spec={partySpec || null}
        onToast={onToast}
        defaultTitles={mode !== 'daily' && mode !== 'challenge'}
      />
    </main>
  )
}
