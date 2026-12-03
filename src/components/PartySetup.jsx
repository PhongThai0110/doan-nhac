import { useState } from 'react'
import { load, save } from '../lib/game'
import { IconMinus, IconPlus, IconUsers } from './icons'
import { Modal, Segmented } from './ui'

const PER_PLAYER = [2, 3, 5]
const defaultNames = ['Người 1', 'Người 2', 'Người 3', 'Người 4']

/** Thiết lập chơi nhóm: 2–4 người chuyền tay nhau một máy, mỗi người số lượt bằng nhau */
export default function PartySetup({ open, onClose, kind, onStart }) {
  const saved = load('dn_party', null)
  const [names, setNames] = useState(() => (Array.isArray(saved?.names) && saved.names.length >= 2 ? saved.names.slice(0, 4) : defaultNames.slice(0, 2)))
  const [per, setPer] = useState(() => (PER_PLAYER.includes(saved?.per) ? saved.per : 3))
  const unit = kind === 'film' ? 'phim' : 'bài'

  const setName = (i, v) => setNames((list) => list.map((n, j) => (j === i ? v.slice(0, 16) : n)))
  const start = () => {
    const clean = names.map((n, i) => n.trim() || defaultNames[i])
    save('dn_party', { names: clean, per })
    onStart({ players: clean, per })
  }

  return (
    <Modal open={open} onClose={onClose} title="Chơi nhóm">
      <p className="mt-2 text-sm text-ink-muted">
        Chuyền máy cho nhau: mỗi người lần lượt đoán {per} {unit}, ai nhiều điểm nhất thắng. Dùng kho {unit} và độ khó đang chọn ở sảnh.
      </p>
      <p className="label mt-5">Người chơi</p>
      <ol className="mt-2 grid gap-2">
        {names.map((n, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="flex h-11 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[.05] text-sm font-bold text-ink-muted">{i + 1}</span>
            <input
              value={n}
              onChange={(e) => setName(i, e.target.value)}
              onFocus={(e) => e.target.select()}
              aria-label={`Tên người chơi ${i + 1}`}
              className="h-11 min-w-0 flex-1 rounded-lg border border-white/10 bg-night-950/60 px-3 text-[15px] font-semibold text-ink focus:border-coral/60 focus:outline-none"
            />
            {names.length > 2 && (
              <button className="icon-btn" onClick={() => setNames((l) => l.filter((_, j) => j !== i))} aria-label={`Bớt người chơi ${i + 1}`}>
                <IconMinus size={18} />
              </button>
            )}
          </li>
        ))}
      </ol>
      {names.length < 4 && (
        <button
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-ink"
          onClick={() => setNames((l) => [...l, defaultNames[l.length]])}
        >
          <IconPlus size={16} /> Thêm người chơi
        </button>
      )}
      <p className="label mt-5">Số {unit} mỗi người</p>
      <div className="mt-2">
        <Segmented label={`Số ${unit} mỗi người`} options={PER_PLAYER.map((v) => ({ value: v, label: `${v} ${unit}` }))} value={per} onChange={setPer} />
      </div>
      <button className="btn-primary mt-6 w-full" onClick={start}>
        <IconUsers size={18} /> Bắt đầu · {names.length * per} lượt
      </button>
    </Modal>
  )
}
