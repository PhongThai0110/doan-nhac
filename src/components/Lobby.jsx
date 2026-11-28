import { MATCH_LENGTHS, REGIONS } from '../lib/constants'
import { ALL_SONGS, REGION_KEYS, load, regionsKey, songsOf, todayKey } from '../lib/game'
import { IconArrowRight, IconCalendar, IconCheck, IconShuffle } from './icons'
import { Wordmark } from './ui'

export default function Lobby({ regions, setRegions, matchLen, setMatchLen, onDaily, onSolo, onHelp }) {
  const allOn = regions.length === REGION_KEYS.length
  const daily = load('dn_daily', {})[`${todayKey()}|${regionsKey(regions)}`]
  const poolSize = songsOf(regions).length

  // Chọn nhiều khu vực:
  // - "Tất cả" bật lại toàn bộ.
  // - Khi đang ở "Tất cả", chạm một khu vực sẽ chỉ chọn riêng khu vực đó (nhanh hơn bỏ chọn 4 cái còn lại).
  // - Sau đó mỗi lần chạm là bật/tắt; luôn giữ lại ít nhất 1 khu vực.
  const toggle = (key) => {
    if (key === 'ALL') return setRegions(REGION_KEYS)
    if (allOn) return setRegions([key])
    if (regions.includes(key)) {
      if (regions.length > 1) setRegions(regions.filter((r) => r !== key))
    } else {
      setRegions(REGION_KEYS.filter((r) => r === key || regions.includes(r)))
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-56px)] w-full max-w-xl flex-col px-4 pb-10 pt-10 sm:pt-14">
      <section className="animate-rise text-center">
        <h1>
          <Wordmark className="text-5xl sm:text-6xl" />
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-base text-ink-muted">Nghe 1 giây là biết bài gì? Đoán sai được nghe dài hơn ♪</p>
      </section>

      <section className="mt-10" aria-label="Chọn kho nhạc">
        <div className="flex items-baseline justify-between gap-3">
          <p className="label">Kho nhạc</p>
          <p className="text-xs text-ink-faint">
            {allOn ? 'Tất cả khu vực' : `${regions.length} khu vực`} · <span className="tabular-nums">{poolSize}</span> bài
          </p>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {REGIONS.map((r) => {
            const active = r.key === 'ALL' ? allOn : !allOn && regions.includes(r.key)
            return (
              <button
                key={r.key}
                onClick={() => toggle(r.key)}
                aria-pressed={active}
                className={`relative rounded-xl border px-1 py-2.5 text-center transition-colors ${
                  active
                    ? 'border-coral/70 bg-coral/[.12] text-ink'
                    : 'border-white/[.07] bg-night-950/60 text-ink-muted hover:border-white/20 hover:text-ink'
                }`}
              >
                {active && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-coral text-white ring-2 ring-night-800">
                    <IconCheck size={10} strokeWidth={3.5} />
                  </span>
                )}
                <span className="block whitespace-nowrap text-[13px] font-bold">{r.key === 'ALL' ? 'Tất cả' : r.label}</span>
                <span className="block text-[11px] tabular-nums text-ink-faint">{songsOf(r.key).length} bài</span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-ink-faint">Chạm để chọn 1 hoặc nhiều khu vực, bài sẽ được chia đều giữa các khu vực đã chọn.</p>
      </section>

      <section className="mt-6" aria-label="Số bài mỗi ván">
        <p className="label">Số bài mỗi ván</p>
        <div role="radiogroup" className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-night-950/70 p-1">
          {MATCH_LENGTHS.map((n) => {
            const active = n === matchLen
            return (
              <button
                key={n}
                role="radio"
                aria-checked={active}
                onClick={() => setMatchLen(n)}
                className={`rounded-lg py-2 text-sm font-bold tabular-nums transition-colors ${
                  active ? 'bg-night-600 text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {n} bài
              </button>
            )
          })}
        </div>
      </section>

      <section className="mt-6 grid gap-3">
        <button
          onClick={onSolo}
          className="group flex items-center gap-4 rounded-2xl bg-coral p-4 text-left text-white transition-colors hover:bg-coral-400"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <IconShuffle size={22} />
          </span>
          <span className="flex-1">
            <span className="block text-base font-bold">Chơi một mình</span>
            <span className="block text-sm text-white/80">Ván {matchLen} bài liên tiếp, cộng dồn điểm</span>
          </span>
          <IconArrowRight className="transition-transform group-hover:translate-x-0.5" />
        </button>
        <button
          onClick={onDaily}
          className="group flex items-center gap-4 rounded-2xl border border-white/[.08] bg-night-700 p-4 text-left transition-colors hover:bg-night-600"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[.06] text-ink">
            <IconCalendar size={22} />
          </span>
          <span className="flex-1">
            <span className="block text-base font-bold">Bài hôm nay</span>
            <span className="block text-sm text-ink-muted">1 bài cố định mỗi ngày cho mọi người</span>
          </span>
          {daily ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-good/15 px-2.5 py-1 text-xs font-bold text-good">
              <IconCheck size={14} /> Đã chơi
            </span>
          ) : (
            <IconArrowRight className="text-ink-muted transition-transform group-hover:translate-x-0.5" />
          )}
        </button>
      </section>

      <button onClick={onHelp} className="mx-auto mt-6 text-sm font-semibold text-ink-muted underline-offset-4 hover:text-ink hover:underline">
        Cách chơi
      </button>

      <p className="mt-auto pt-10 text-center text-xs text-ink-faint">
        {ALL_SONGS.length} bài · lượt xem đối chiếu trực tiếp trên YouTube ngày 26/11/2026
      </p>
    </main>
  )
}
