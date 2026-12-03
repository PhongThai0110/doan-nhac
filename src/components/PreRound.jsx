import { useEffect, useState } from 'react'
import { engine } from '../lib/audioEngine'
import { IconFlag, IconHeadphones, IconUsers } from './icons'

/**
 * Đếm ngược 3-2-1 trước mỗi lượt (đồng thời tải trước nhạc).
 * Chơi nhóm: hiện "Lượt của …" và chờ người đó bấm Sẵn sàng rồi mới đếm, để kịp chuyền máy.
 */
export default function PreRound({ song, kind = 'song', player, onDone, onEnd }) {
  const [ready, setReady] = useState(!player)
  const [n, setN] = useState(3)

  useEffect(() => {
    engine.load(song) // tải trước trong lúc chờ / đếm ngược
  }, [song])

  useEffect(() => {
    if (!ready) return
    if (n === 0) {
      onDone()
      return
    }
    const t = setTimeout(() => setN((x) => x - 1), 850)
    return () => clearTimeout(t)
  }, [n, ready, onDone])

  return (
    <main className="mx-auto flex min-h-[calc(100vh-56px)] max-w-md flex-col items-center justify-center px-4 pb-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-night-700 text-coral">
        {player ? <IconUsers size={32} /> : <IconHeadphones size={32} />}
      </span>
      {player ? (
        <>
          <p className="label mt-6">Chuyền máy cho</p>
          <h2 className="mt-2 text-4xl font-extrabold">{player}</h2>
          <p className="mt-2 text-ink-muted">{kind === 'film' ? 'Đến lượt bạn đoán phim' : 'Đến lượt bạn đoán bài'}</p>
        </>
      ) : (
        <>
          <h2 className="mt-6 text-2xl font-extrabold">Đeo tai nghe nha!</h2>
          <p className="mt-2 text-ink-muted">{kind === 'film' ? 'Nghe nhạc phim rồi đoán tên bộ phim' : 'Nghe vài giây rồi đoán tên bài'}</p>
        </>
      )}
      {ready ? (
        <>
          <div key={n} className="mt-10 h-24 animate-pop text-8xl font-extrabold tabular-nums text-ink">
            {n > 0 ? n : ''}
          </div>
          <div className="mt-6 flex gap-1.5" aria-hidden>
            {[3, 2, 1].map((x) => (
              <span key={x} className={`h-1.5 w-8 rounded-full transition-colors ${n <= x - 1 || n < x ? 'bg-coral' : 'bg-white/10'}`} />
            ))}
          </div>
        </>
      ) : (
        <button className="btn-primary mt-10 w-full max-w-xs" onClick={() => setReady(true)} autoFocus>
          {player} sẵn sàng
        </button>
      )}
      <button className="mt-12 inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink" onClick={onEnd}>
        <IconFlag size={16} /> Kết thúc ván
      </button>
    </main>
  )
}
