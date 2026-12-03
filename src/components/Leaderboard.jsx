import { useEffect, useState } from 'react'
import { MATCH_LENGTHS, STEPS } from '../lib/constants'
import { poolKeyOf, poolLabel } from '../lib/pools'
import { getName, rankOf, setName, submitScore, topScores, vnDay } from '../lib/online'
import { IconTrophy } from './icons'
import { Segmented, Spinner } from './ui'

const SQ = { 0: 'bg-good', 1: 'bg-good', 2: 'bg-good', 3: 'bg-good', 4: 'bg-good', 5: 'bg-good', x: 'bg-bad' }
const DIFF = { easy: 'Dễ', normal: '', hard: 'Khó' }

function Rows({ rows, mine, kind }) {
  if (!rows.length) return <p className="py-6 text-center text-sm text-ink-muted">Chưa có ai trên bảng. Hãy là người đầu tiên!</p>
  return (
    <ol className="divide-y divide-white/[.06]">
      {rows.map((r, i) => (
        <li key={r.id} className={`flex items-center gap-3 py-2.5 ${r.id === mine ? 'rounded-lg bg-coral/10 px-2' : ''}`}>
          <span className={`w-7 text-center text-sm font-extrabold tabular-nums ${i < 3 ? 'text-warn' : 'text-ink-faint'}`}>{i + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">
              {r.name}
              {DIFF[r.difficulty] && <span className="ml-1.5 rounded bg-white/[.08] px-1 text-[10px] font-bold text-ink-muted">{DIFF[r.difficulty]}</span>}
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="flex gap-[3px]">
                {r.results.split('').map((c, j) => (
                  <span key={j} className={`h-2 w-2 rounded-sm ${SQ[c] ?? 'bg-white/20'}`} title={c === 'x' ? 'Không đoán ra' : `${STEPS[+c]}s`} />
                ))}
              </span>
              {r.mode !== 'daily' && <span className="truncate text-[11px] text-ink-faint">{poolLabel(kind, r.pool)}</span>}
            </div>
          </div>
          <span className="text-base font-extrabold tabular-nums">{r.score}</span>
        </li>
      ))}
    </ol>
  )
}

/** Màn bảng xếp hạng (mở từ sảnh) */
export default function Leaderboard({ kind: initialKind, regions, fgroups, matchLen, onBack }) {
  const [kind, setKind] = useState(initialKind)
  const [scope, setScope] = useState('daily')
  const [len, setLen] = useState(matchLen)
  const pool = poolKeyOf(kind, regions, fgroups)
  const queryKey = `${kind}|${scope}|${pool}|${len}`
  const [result, setResult] = useState({ key: '', rows: [], error: '' })
  const loading = result.key !== queryKey

  useEffect(() => {
    let alive = true
    topScores({ kind, mode: scope, pool, rounds: len, limit: 30 })
      .then((rows) => alive && setResult({ key: queryKey, rows: rows ?? [], error: '' }))
      .catch(() => alive && setResult({ key: queryKey, rows: [], error: 'Không tải được bảng xếp hạng. Kiểm tra mạng rồi thử lại.' }))
    return () => {
      alive = false
    }
  }, [kind, scope, pool, len, queryKey])
  const state = { loading, rows: result.rows, error: result.error }

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-12 pt-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="label">Bảng xếp hạng</p>
          <h1 className="mt-1 text-2xl font-extrabold">{kind === 'film' ? 'Đoán phim' : 'Đoán bài hát'}</h1>
        </div>
        <button className="btn-ghost h-10 px-3 text-sm" onClick={onBack}>
          Về sảnh
        </button>
      </div>
      <div className="mt-4 grid gap-2">
        <Segmented
          label="Chế độ"
          options={[
            { value: 'song', label: 'Bài hát' },
            { value: 'film', label: 'Phim' },
          ]}
          value={kind}
          onChange={setKind}
        />
        <Segmented
          label="Phạm vi"
          options={[
            { value: 'daily', label: kind === 'film' ? 'Phim hôm nay' : 'Bài hôm nay' },
            { value: 'solo', label: '7 ngày qua' },
          ]}
          value={scope}
          onChange={setScope}
        />
        {scope === 'solo' && (
          <Segmented label="Số lượt" options={MATCH_LENGTHS.map((n) => ({ value: n, label: `Ván ${n}` }))} value={len} onChange={setLen} />
        )}
      </div>
      <p className="mt-3 text-xs text-ink-faint">
        {scope === 'daily'
          ? `Ngày ${vnDay().split('-').reverse().join('/')} · kho đang chọn: ${poolLabel(kind, pool)} (mỗi tổ hợp kho có ${kind === 'film' ? 'phim' : 'bài'} hôm nay riêng)`
          : `Ván ${len} ${kind === 'film' ? 'phim' : 'bài'} chơi một mình trong 7 ngày qua, mọi kho và độ khó`}
      </p>
      <section className="panel mt-3 p-3">
        {state.loading ? (
          <div className="flex justify-center py-8 text-ink-muted">
            <Spinner />
          </div>
        ) : state.error ? (
          <p className="py-6 text-center text-sm text-bad">{state.error}</p>
        ) : (
          <Rows rows={state.rows} kind={kind} mine={null} />
        )}
      </section>
    </main>
  )
}

/** Thẻ "Gửi điểm" ở màn tổng kết */
export function SubmitScore({ kind, mode, pool, rounds, total, difficulty }) {
  const [name, setNameState] = useState(getName)
  const [state, setState] = useState({ step: 'idle', rank: null, rows: [], mine: null, error: '' })
  const score = rounds.reduce((s, r) => s + r.points, 0)
  const results = rounds.map((r) => (r.solvedAt == null ? 'x' : String(r.solvedAt))).join('')

  const send = async () => {
    if (!name.trim()) return setState((s) => ({ ...s, error: 'Nhập tên để lên bảng nhé' }))
    setName(name)
    setState((s) => ({ ...s, step: 'sending', error: '' }))
    try {
      const row = await submitScore({ name, kind, mode, pool, rounds: total, score, results, difficulty })
      const [rank, rows] = await Promise.all([rankOf(row), topScores({ kind, mode, pool, rounds: total, limit: 5 })])
      setState({ step: 'done', rank, rows: rows ?? [], mine: row.id, error: '' })
    } catch {
      setState((s) => ({ ...s, step: 'idle', error: 'Gửi không thành công, thử lại sau nhé.' }))
    }
  }

  return (
    <section className="panel w-full p-4">
      <div className="flex items-center gap-2 text-sm font-bold">
        <IconTrophy size={18} className="text-warn" />
        {state.step === 'done' ? `Bạn đứng hạng ${state.rank} ${mode === 'daily' ? 'hôm nay' : 'trong 7 ngày qua'}` : 'Lên bảng xếp hạng'}
      </div>
      {state.step === 'done' ? (
        <div className="mt-2">
          <Rows rows={state.rows} kind={kind} mine={state.mine} />
        </div>
      ) : (
        <>
          <p className="mt-1 text-xs text-ink-muted">
            {mode === 'daily' ? `${kind === 'film' ? 'Phim' : 'Bài'} hôm nay · ${poolLabel(kind, pool)}` : `Ván ${total} ${kind === 'film' ? 'phim' : 'bài'} · 7 ngày`} · {score} điểm
          </p>
          <div className="mt-2.5 flex gap-2">
            <input
              value={name}
              onChange={(e) => setNameState(e.target.value.slice(0, 24))}
              placeholder="Tên hiển thị"
              aria-label="Tên hiển thị trên bảng xếp hạng"
              className="h-11 min-w-0 flex-1 rounded-lg border border-white/10 bg-night-950/60 px-3 text-sm text-ink placeholder:text-ink-faint focus:border-coral/60 focus:outline-none"
            />
            <button className="btn-light h-11 px-4 text-sm" onClick={send} disabled={state.step === 'sending'}>
              {state.step === 'sending' ? <Spinner className="h-4 w-4" /> : 'Gửi điểm'}
            </button>
          </div>
          {state.error && <p className="mt-2 text-xs text-bad">{state.error}</p>}
        </>
      )}
    </section>
  )
}
