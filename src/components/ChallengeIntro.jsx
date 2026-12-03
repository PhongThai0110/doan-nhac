import { STEPS } from '../lib/constants'
import { IconSwords } from './icons'

/** Màn mở đầu khi bạn bè gửi link thách đấu */
export default function ChallengeIntro({ challenge, onAccept, onLater }) {
  const isFilm = challenge.kind === 'film'
  const unit = isFilm ? 'phim' : 'bài'
  const n = challenge.queue.length
  const correct = challenge.results.filter((r) => r != null).length
  return (
    <main className="mx-auto flex min-h-[calc(100vh-56px)] max-w-md flex-col items-center justify-center px-4 pb-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-coral/15 text-coral">
        <IconSwords size={32} />
      </span>
      <p className="label mt-6">Lời thách đấu · {isFilm ? 'Đoán phim' : 'Đoán bài hát'}</p>
      <h1 className="mt-2 text-balance text-2xl font-extrabold leading-tight">
        {challenge.name || 'Một người bạn'} được <span className="text-coral">{challenge.score} điểm</span> với {n} {unit} này
      </h1>
      {challenge.label && <p className="mt-1 text-sm text-ink-muted">Chủ đề: {challenge.label}</p>}
      <div className="mt-5 flex flex-wrap justify-center gap-1.5" aria-label="Kết quả của người thách đấu">
        {challenge.results.map((r, i) => (
          <span
            key={i}
            className={`flex h-9 w-9 items-center justify-center rounded-lg text-[11px] font-bold ${r == null ? 'bg-bad/15 text-bad' : 'bg-good/15 text-good'}`}
            title={r == null ? 'Không đoán ra' : `Đúng sau ${STEPS[r]} giây`}
          >
            {r == null ? '✕' : `${STEPS[r]}s`}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-muted">
        Đoán đúng {correct}/{n}. Bạn sẽ nghe đúng {n} {unit} đó theo cùng thứ tự, kết quả được so từng lượt ở cuối ván.
      </p>
      {challenge.missing > 0 && (
        <p className="mt-2 text-xs text-warn">
          {challenge.missing} {unit} trong link không còn trong kho nên được bỏ qua.
        </p>
      )}
      <button className="btn-primary mt-8 w-full max-w-xs" onClick={onAccept}>
        Nhận thách đấu
      </button>
      <button className="mt-4 text-sm font-semibold text-ink-muted hover:text-ink" onClick={onLater}>
        Để sau, về sảnh
      </button>
    </main>
  )
}
