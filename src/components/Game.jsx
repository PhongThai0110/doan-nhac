import { useEffect, useMemo, useRef, useState } from 'react'
import { engine, useEngine } from '../lib/audioEngine'
import { AUTOPLAY_ON_UNLOCK, MAX_SECONDS, POINTS, STEPS, fmtTime } from '../lib/constants'
import { filmHints, filmIndex, hintsShown, sameDirector } from '../lib/films'
import { ALL_SONGS, sameArtist } from '../lib/game'
import { buildIndex, normalize, searchSongs } from '../lib/search'
import { IconFlag, IconLock, IconPause, IconPlay, IconSearch, IconSkip, IconX } from './icons'
import { Spinner } from './ui'

const searchIndex = buildIndex(ALL_SONGS)
const pct = (s) => `${(s / MAX_SECONDS) * 100}%`
// Dòng phụ: ca sĩ (bài hát) hoặc năm · thể loại (phim)
const subOf = (item) => item.artist ?? `${item.year} · ${item.type}`

/* ---------- Thanh chạy nhạc 0:00 – 0:16, 6 phân đoạn + mốc chỉ vị trí ---------- */
function Timeline({ unlocked, elapsed, playing }) {
  return (
    <div className="w-full select-none">
      <div className="relative mb-1.5 h-6">
        <div
          className="absolute -translate-x-1/2 text-xs font-bold tabular-nums text-ink transition-[left] duration-300"
          style={{ left: pct(unlocked) }}
        >
          {unlocked}s
          <span className="mx-auto mt-0.5 block h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-ink" />
        </div>
      </div>
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-night-950">
        <div className="absolute inset-y-0 left-0 bg-white/[.16] transition-[width] duration-300" style={{ width: pct(unlocked) }} />
        <div
          className="absolute inset-y-0 left-0 bg-coral"
          style={{ width: pct(Math.min(elapsed, unlocked)), transition: playing ? 'none' : 'width .2s' }}
        />
        {STEPS.slice(0, -1).map((s) => (
          <span key={s} className="absolute inset-y-0 w-[2px] bg-night-800" style={{ left: pct(s) }} />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs font-medium tabular-nums text-ink-faint">
        <span>{fmtTime(playing ? elapsed : 0)}</span>
        <span>{fmtTime(MAX_SECONDS)}</span>
      </div>
    </div>
  )
}

/* ---------- 6 ô lịch sử đoán ---------- */
const ROW_TONE = {
  skip: 'border-white/[.06] bg-white/[.04] text-ink-muted',
  wrong: 'border-bad/30 bg-bad/10 text-ink',
  artist: 'border-warn/35 bg-warn/10 text-ink',
  correct: 'border-good/40 bg-good/10 text-ink',
}
const DOT = { wrong: 'bg-bad', artist: 'bg-warn', correct: 'bg-good', skip: 'bg-white/25' }

function GuessRows({ guesses, step }) {
  return (
    <ol className="flex w-full flex-col gap-1.5">
      {STEPS.map((s, i) => {
        const g = guesses[i]
        const current = i === step && !g
        const tone = g ? ROW_TONE[g.type] : current ? 'border-white/25 bg-night-700' : 'border-white/[.06] bg-night-700/50'
        return (
          <li key={s} className={`flex h-11 items-center gap-3 rounded-xl border px-3.5 text-sm transition-colors ${tone} ${g ? 'animate-rise' : ''}`}>
            {g && <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${DOT[g.type]}`} />}
            <span className="min-w-0 flex-1 truncate">
              {g?.type === 'skip' && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <IconSkip size={14} /> Đã bỏ qua
                </span>
              )}
              {g && g.type !== 'skip' && (
                <>
                  <span className="font-semibold">{g.song.title}</span>
                  <span className="text-ink-muted"> · {subOf(g.song)}</span>
                </>
              )}
            </span>
            <span className="shrink-0 text-[11px] font-semibold tabular-nums text-ink-faint">{s}s</span>
          </li>
        )
      })}
    </ol>
  )
}

/* ---------- Ô tìm kiếm + autocomplete ---------- */
function GuessInput({ index, kind, query, setQuery, selected, setSelected, onSubmit, triedIds, shake }) {
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const inputRef = useRef(null)
  const blurTimer = useRef(null)
  const results = useMemo(() => searchSongs(index, query, 30), [index, query])
  const openList = () => {
    clearTimeout(blurTimer.current)
    setOpen(true)
  }
  const choose = (song) => {
    setSelected(song)
    setQuery(kind === 'film' ? `${song.title} (${song.year})` : `${song.title} - ${song.artist}`)
    setOpen(false)
  }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      openList()
      setHi((h) => Math.min(h + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHi((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Escape') {
      setOpen(false)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (open && results[hi] && !selected) choose(results[hi])
      else onSubmit()
    }
  }

  return (
    <div className={`relative w-full ${shake ? 'animate-shake' : ''}`}>
      {open && query && !selected && (
        <ul
          role="listbox"
          className="scroll-thin absolute bottom-full left-0 right-0 z-30 mb-2 max-h-72 overflow-y-auto rounded-xl border border-white/10 bg-night-600 p-1 shadow-2xl"
        >
          {results.length === 0 && <li className="px-3 py-3 text-sm text-ink-muted">{kind === 'film' ? 'Không tìm thấy phim nào' : 'Không tìm thấy bài nào'}</li>}
          {results.map((s, i) => {
            const tried = triedIds.has(s.id)
            return (
              <li
                key={s.id}
                role="option"
                aria-selected={i === hi}
                onMouseDown={(e) => {
                  e.preventDefault()
                  choose(s)
                }}
                onMouseEnter={() => setHi(i)}
                className={`cursor-pointer rounded-lg px-3 py-2 ${i === hi ? 'bg-white/[.08]' : ''} ${tried ? 'opacity-40' : ''}`}
              >
                <div className="truncate text-sm font-bold leading-snug">
                  {s.title}
                  {s.originalTitle && normalize(s.originalTitle) !== normalize(s.title) && (
                    <span className="font-medium text-ink-muted"> {s.originalTitle}</span>
                  )}
                </div>
                <div className="truncate text-xs text-ink-muted">
                  {subOf(s)}
                  {tried && <span className="text-bad"> · đã đoán</span>}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <div
        className={`flex h-12 items-center gap-2.5 rounded-xl border bg-night-950/60 px-3.5 transition-colors ${
          open || selected ? 'border-coral/60' : 'border-white/10'
        }`}
      >
        <IconSearch size={18} className="shrink-0 text-ink-faint" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setSelected(null)
            openList()
            setHi(0)
          }}
          onFocus={openList}
          onBlur={() => (blurTimer.current = setTimeout(() => setOpen(false), 120))}
          onKeyDown={onKey}
          placeholder={kind === 'film' ? 'Biết phim nào? Gõ tên phim...' : 'Biết bài này? Gõ tên bài hoặc ca sĩ...'}
          aria-label={kind === 'film' ? 'Tên phim' : 'Tên bài hát'}
          className="h-full w-full bg-transparent text-[15px] font-medium text-ink placeholder:text-ink-faint focus:outline-none"
          autoComplete="off"
          spellCheck={false}
        />
        {query && (
          <button
            className="text-ink-faint hover:text-ink"
            onClick={() => {
              setQuery('')
              setSelected(null)
              inputRef.current?.focus()
            }}
            aria-label="Xoá"
          >
            <IconX size={16} />
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- Gợi ý dần (chế độ phim) ---------- */
function HintBar({ film, misses }) {
  const shown = hintsShown(misses)
  return (
    <div className="grid w-full grid-cols-3 gap-1.5" aria-label="Gợi ý">
      {filmHints(film).map((h, i) => {
        const open = i < shown
        return (
          <div
            key={h.label}
            className={`min-w-0 rounded-xl border px-2.5 py-2 text-center transition-colors ${
              open ? 'animate-rise border-coral/40 bg-coral/[.08]' : 'border-white/[.06] bg-night-700/50'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-ink-faint">{h.label}</div>
            {open ? (
              <div className="mt-0.5 truncate text-[13px] font-bold text-ink" title={h.value}>
                {h.value}
              </div>
            ) : (
              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-ink-faint">
                <IconLock size={11} /> sau lần sai {i + 2}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ---------- Màn chơi chính ---------- */
export default function Game({ song, kind = 'song', onFinish, onEnd, onReport }) {
  const isFilm = kind === 'film'
  const index = isFilm ? filmIndex : searchIndex
  const audio = useEngine()
  const [step, setStep] = useState(0)
  const [guesses, setGuesses] = useState([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [shake, setShake] = useState(false)
  const unlocked = STEPS[step]
  const triedIds = useMemo(() => new Set(guesses.filter((g) => g.song).map((g) => g.song.id)), [guesses])

  useEffect(() => {
    engine.playSegment(STEPS[0]) // tự phát 1 giây đầu khi vào bài
    return () => engine.stop()
  }, [song])

  const togglePlay = () => (audio.playing ? engine.stop() : engine.playSegment(unlocked))

  const finish = (list, solvedAt) => {
    engine.stop()
    onFinish({ song, guesses: list, solvedAt, points: solvedAt == null ? 0 : POINTS[solvedAt] })
  }

  const advance = (entry) => {
    const list = [...guesses, entry]
    setGuesses(list)
    setQuery('')
    setSelected(null)
    if (step >= STEPS.length - 1) return finish(list, null)
    const next = step + 1
    setStep(next)
    if (AUTOPLAY_ON_UNLOCK) engine.playSegment(STEPS[next])
  }

  const submit = () => {
    let pick = selected
    if (!pick) {
      const r = searchSongs(index, query, 2)
      if (r.length === 1) pick = r[0]
    }
    if (!pick) {
      setShake(true)
      setTimeout(() => setShake(false), 400)
      return
    }
    const answerId = isFilm ? song.film.id : song.id
    // Ô vàng: đúng ca sĩ (đoán bài) / cùng đạo diễn (đoán phim)
    const near = isFilm ? sameDirector(pick, song.film) : sameArtist(pick, song)
    if (pick.id === answerId) finish([...guesses, { type: 'correct', song: pick }], step)
    else advance({ type: near ? 'artist' : 'wrong', song: pick })
  }

  const loading = audio.status === 'loading' || audio.status === 'idle'
  const skipLabel = step < STEPS.length - 1 ? `Bỏ qua +${STEPS[step + 1] - STEPS[step]}s` : 'Bỏ qua'

  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 pb-10 pt-4">
      <GuessRows guesses={guesses} step={step} />

      <Timeline unlocked={unlocked} elapsed={audio.elapsed} playing={audio.playing} />

      <div className="flex flex-col items-center gap-2">
        <button
          onClick={togglePlay}
          disabled={audio.status === 'error'}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-coral text-white transition-[transform,background-color] hover:bg-coral-400 active:scale-95 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral"
          aria-label={audio.playing ? 'Dừng' : 'Phát'}
        >
          {loading && audio.playing ? <Spinner /> : audio.playing ? <IconPause size={26} /> : <IconPlay size={28} className="ml-1" />}
        </button>
        <p className="text-sm text-ink-muted">
          {audio.status === 'error' ? (
            <>
              Không phát được bài này — hãy bỏ qua
              {onReport && (
                <>
                  {' · '}
                  <button className="font-semibold text-ink underline underline-offset-2" onClick={onReport}>
                    báo lỗi
                  </button>
                </>
              )}
            </>
          ) : loading ? (
            'Đang tải nhạc…'
          ) : (
            <>
              Đang mở <b className="text-ink">{unlocked} giây</b> — đúng bây giờ được <b className="text-coral">{POINTS[step]} điểm</b>
            </>
          )}
        </p>
        {audio.source === 'itunes' && (
          <p className="text-[11px] text-warn/80" title={audio.note ?? ''}>
            Đang dùng bản nghe thử iTunes (video YouTube bị chặn nhúng)
          </p>
        )}
      </div>

      {isFilm && <HintBar film={song.film} misses={guesses.length} />}

      <GuessInput
        index={index}
        kind={kind}
        query={query}
        setQuery={setQuery}
        selected={selected}
        setSelected={setSelected}
        onSubmit={submit}
        triedIds={triedIds}
        shake={shake}
      />

      <div className="grid w-full grid-cols-2 gap-2.5">
        <button className="btn-light" onClick={() => advance({ type: 'skip' })}>
          <IconSkip size={16} /> {skipLabel}
        </button>
        <button className="btn-primary" onClick={submit}>
          Gửi
        </button>
      </div>

      <button className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-ink-faint hover:text-ink" onClick={onEnd}>
        <IconFlag size={16} /> Kết thúc ván
      </button>
    </main>
  )
}
