import { useMemo, useState } from 'react'
import { REGIONS } from '../lib/constants'
import { FILM_THEMES, SONG_THEMES, searchArtists, songsOfArtists } from '../lib/themes'
import { IconArrowRight, IconCheck, IconSearch, IconX } from './icons'

const regionLabel = (k) => REGIONS.find((r) => r.key === k)?.short ?? k

function ThemeCard({ theme, onPick, n }) {
  const count = Math.min(n, theme.items.length)
  return (
    <button
      onClick={() => onPick(theme)}
      className="group flex items-center gap-3 rounded-xl border border-white/[.07] bg-night-700 px-3.5 py-3 text-left transition-colors hover:border-white/20 hover:bg-night-600"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold">{theme.label}</span>
        <span className="block truncate text-xs text-ink-muted">
          {theme.sub} · ván {count}
        </span>
      </span>
      <IconArrowRight size={18} className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
    </button>
  )
}

/** Tự chọn nhiều ca sĩ để tạo bộ riêng */
function ArtistBuilder({ n, onPick }) {
  const [q, setQ] = useState('')
  const [chosen, setChosen] = useState([]) // [{key,name,songs}]
  const results = useMemo(() => searchArtists(q), [q])
  const total = chosen.reduce((s, a) => s + a.songs.length, 0)
  const toggle = (a) => setChosen((l) => (l.some((x) => x.key === a.key) ? l.filter((x) => x.key !== a.key) : [...l, a]))
  const start = () =>
    onPick({
      id: `custom:${chosen.map((a) => a.key).join('|')}`,
      label: chosen.length === 1 ? chosen[0].name : `${chosen.length} ca sĩ tự chọn`,
      items: songsOfArtists(chosen.map((a) => a.key)),
    })
  return (
    <section className="panel p-4">
      <p className="text-[15px] font-bold">Tự chọn ca sĩ</p>
      <p className="mt-0.5 text-xs text-ink-muted">Chọn một hoặc nhiều ca sĩ, cần tổng ít nhất 3 bài.</p>
      {chosen.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {chosen.map((a) => (
            <button
              key={a.key}
              onClick={() => toggle(a)}
              className="inline-flex items-center gap-1 rounded-full bg-coral/15 px-2.5 py-1 text-xs font-bold text-ink hover:bg-coral/25"
            >
              {a.name} <span className="text-ink-faint">{a.songs.length}</span> <IconX size={12} />
            </button>
          ))}
        </div>
      )}
      <div className="mt-3 flex h-11 items-center gap-2 rounded-lg border border-white/10 bg-night-950/60 px-3">
        <IconSearch size={16} className="text-ink-faint" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm ca sĩ (vd. son tung, jay chou)…"
          aria-label="Tìm ca sĩ"
          className="h-full w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
        />
      </div>
      <ul className="scroll-thin mt-2 max-h-56 overflow-y-auto">
        {results.map((a) => {
          const on = chosen.some((x) => x.key === a.key)
          return (
            <li key={a.key}>
              <button
                onClick={() => toggle(a)}
                aria-pressed={on}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-white/[.05]"
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-md border ${on ? 'border-coral bg-coral text-white' : 'border-white/20'}`}>
                  {on && <IconCheck size={12} strokeWidth={3.5} />}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{a.name}</span>
                <span className="text-xs text-ink-faint">
                  {regionLabel(a.region)} · {a.songs.length} bài
                </span>
              </button>
            </li>
          )
        })}
        {!results.length && <li className="px-2 py-3 text-sm text-ink-muted">Không tìm thấy ca sĩ nào</li>}
      </ul>
      <button className="btn-primary mt-3 w-full" disabled={total < 3} onClick={start}>
        {total === 0 ? 'Chọn ca sĩ để bắt đầu' : total < 3 ? `Cần ít nhất 3 bài (đang có ${total})` : `Chơi ${Math.min(n, total)} bài (trong ${total} bài)`}
      </button>
    </section>
  )
}

/** Màn chọn chủ đề */
export default function ThemePicker({ kind, matchLen, onPick, onBack }) {
  const isFilm = kind === 'film'
  const songGroups = useMemo(() => {
    const by = {}
    SONG_THEMES.forEach((t) => {
      const r = t.items[0].region
      ;(by[r] ||= []).push(t)
    })
    return REGIONS.filter((r) => by[r.key]).map((r) => ({ title: r.label, themes: by[r.key] }))
  }, [])
  const sections = isFilm
    ? [
        { title: 'Theo thể loại', themes: FILM_THEMES.types.filter((t) => t.items.length >= 3) },
        { title: 'Theo đạo diễn', themes: FILM_THEMES.directors },
      ]
    : songGroups

  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-12 pt-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="label">Chơi theo chủ đề</p>
          <h1 className="mt-1 text-2xl font-extrabold">{isFilm ? 'Chọn một bộ phim' : 'Chọn ca sĩ hoặc bộ có sẵn'}</h1>
        </div>
        <button className="btn-ghost h-10 shrink-0 whitespace-nowrap px-3 text-sm" onClick={onBack}>
          Về sảnh
        </button>
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        Mỗi ván {matchLen} {isFilm ? 'phim' : 'bài'} (ít hơn nếu bộ nhỏ). Ván theo chủ đề không tính lên bảng xếp hạng.
      </p>
      {!isFilm && (
        <div className="mt-5">
          <ArtistBuilder n={matchLen} onPick={onPick} />
        </div>
      )}
      {sections.map((s) => (
        <section key={s.title} className="mt-6">
          <p className="label">{s.title}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {s.themes.map((t) => (
              <ThemeCard key={t.id} theme={t} onPick={onPick} n={matchLen} />
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}
