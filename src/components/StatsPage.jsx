import { useMemo, useState } from 'react'
import { MATCH_LENGTHS, STEPS } from '../lib/constants'
import { buildStats } from '../lib/history'
import { FILM_STATS_KEY } from '../lib/films'
import { IconChart } from './icons'
import { Segmented } from './ui'

const pct = (x) => `${Math.round(x * 100)}%`
const sec = (x) => (x == null ? '–' : `${x.toFixed(1)}s`)

function Tile({ value, label }) {
  return (
    <div className="rounded-xl border border-white/[.07] bg-night-700 px-3 py-3 text-center">
      <div className="text-2xl font-extrabold tabular-nums">{value}</div>
      <div className="mt-0.5 text-[11px] text-ink-faint">{label}</div>
    </div>
  )
}

function Dist({ dist }) {
  const max = Math.max(1, ...dist)
  const labels = [...STEPS.map((s) => `${s}s`), '✕']
  return (
    <div className="space-y-1">
      {dist.map((c, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <span className="w-7 text-right font-semibold tabular-nums text-ink-faint">{labels[i]}</span>
          <div className="h-5 flex-1">
            <div
              className={`flex h-full min-w-[22px] items-center justify-end rounded px-1.5 font-bold tabular-nums ${i === 6 ? 'bg-bad/70' : 'bg-good/80 text-night-900'}`}
              style={{ width: `${(c / max) * 100}%` }}
            >
              {c}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function RateRows({ rows, empty }) {
  if (!rows.length) return <p className="text-sm text-ink-muted">{empty}</p>
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold">{r.label}</span>
            <span className="shrink-0 text-xs tabular-nums text-ink-muted">
              {r.wins}/{r.plays} đúng · TB {sec(r.avg)}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[.07]">
            <div className="h-full rounded-full bg-coral" style={{ width: pct(r.rate) }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function ItemRows({ rows }) {
  return (
    <ul className="divide-y divide-white/[.06]">
      {rows.map((r) => (
        <li key={r.key} className="flex items-center gap-3 py-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{r.label}</div>
            <div className="truncate text-xs text-ink-muted">{r.sub}</div>
          </div>
          <span className="shrink-0 text-xs font-bold tabular-nums text-bad">{r.plays - r.wins} lần sai</span>
        </li>
      ))}
    </ul>
  )
}

export default function StatsPage({ kind: initialKind, onBack }) {
  const [kind, setKind] = useState(initialKind)
  const [confirm, setConfirm] = useState(false)
  const [version, setVersion] = useState(0)
  const st = useMemo(() => {
    void version // tính lại sau khi xoá thống kê
    return buildStats(kind)
  }, [kind, version])
  const isFilm = kind === 'film'
  const unit = isFilm ? 'phim' : 'bài'

  const reset = () => {
    if (!confirm) return setConfirm(true)
    try {
      localStorage.removeItem(isFilm ? FILM_STATS_KEY : 'dn_stats')
      const m = JSON.parse(localStorage.getItem('dn_matches') || '[]').filter((x) => x.k !== kind)
      localStorage.setItem('dn_matches', JSON.stringify(m))
    } catch {
      /* ignore */
    }
    setConfirm(false)
    setVersion((v) => v + 1)
  }

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-12 pt-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="label">Thống kê của bạn</p>
          <h1 className="mt-1 text-2xl font-extrabold">{isFilm ? 'Đoán phim' : 'Đoán bài hát'}</h1>
        </div>
        <button className="btn-ghost h-10 px-3 text-sm" onClick={onBack}>
          Về sảnh
        </button>
      </div>
      <div className="mt-4">
        <Segmented
          label="Chế độ"
          options={[
            { value: 'song', label: 'Bài hát' },
            { value: 'film', label: 'Phim' },
          ]}
          value={kind}
          onChange={(k) => {
            setKind(k)
            setConfirm(false)
          }}
        />
      </div>

      {st.plays === 0 ? (
        <div className="panel mt-6 flex flex-col items-center p-8 text-center">
          <IconChart size={32} className="text-ink-faint" />
          <p className="mt-3 font-bold">Chưa có dữ liệu</p>
          <p className="mt-1 text-sm text-ink-muted">Chơi vài ván {isFilm ? 'đoán phim' : 'đoán bài hát'} rồi quay lại đây nhé.</p>
        </div>
      ) : (
        <>
          <section className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Tile value={st.plays} label={`Lượt ${unit} đã chơi`} />
            <Tile value={pct(st.rate)} label="Tỉ lệ đoán đúng" />
            <Tile value={sec(st.avg)} label="Thời gian TB khi đúng" />
            <Tile value={st.matches} label="Ván đã chơi" />
          </section>

          <section className="panel mt-4 p-4">
            <p className="text-sm font-bold">Kỷ lục ván chơi một mình</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {MATCH_LENGTHS.map((n) => (
                <div key={n} className="rounded-lg bg-white/[.04] py-2.5">
                  <div className="text-xl font-extrabold tabular-nums">{st.best[n] ? st.best[n].s : '–'}</div>
                  <div className="text-[11px] text-ink-faint">
                    Ván {n} {unit} · tối đa {n * 100}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel mt-4 p-4">
            <p className="mb-3 text-sm font-bold">Bạn thường đoán ra sau bao lâu</p>
            <Dist dist={st.dist} />
          </section>

          <section className="panel mt-4 p-4">
            <p className="mb-3 text-sm font-bold">Tỉ lệ đúng theo {isFilm ? 'nhóm phim' : 'khu vực'}</p>
            <RateRows rows={st.groups} empty="Chưa có dữ liệu" />
          </section>

          <section className="panel mt-4 p-4">
            <p className="mb-3 text-sm font-bold">{isFilm ? 'Đạo diễn' : 'Ca sĩ'} bạn đoán giỏi nhất</p>
            <RateRows rows={st.bestPeople} empty={`Cần gặp mỗi ${isFilm ? 'đạo diễn' : 'ca sĩ'} ít nhất 2 lần để xếp hạng.`} />
          </section>

          {st.hardest.length > 0 && (
            <section className="panel mt-4 p-4">
              <p className="mb-1 text-sm font-bold">{isFilm ? 'Phim' : 'Bài'} bạn hay sai nhất</p>
              <ItemRows rows={st.hardest} />
            </section>
          )}

          <div className="mt-6 text-center">
            <button className={`text-sm font-semibold ${confirm ? 'text-bad' : 'text-ink-faint hover:text-ink'}`} onClick={reset}>
              {confirm ? `Bấm lần nữa để xoá thống kê ${isFilm ? 'đoán phim' : 'đoán bài hát'}` : 'Xoá thống kê'}
            </button>
          </div>
        </>
      )}
    </main>
  )
}
