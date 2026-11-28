import { useCallback, useState } from 'react'
import Game from './components/Game'
import Lobby from './components/Lobby'
import PreRound from './components/PreRound'
import Reveal from './components/Reveal'
import Summary from './components/Summary'
import { HelpModal, Toast, TopBar } from './components/ui'
import { engine } from './lib/audioEngine'
import { MATCH_LENGTHS } from './lib/constants'
import { REGION_KEYS, load, pickDaily, pickMatch, recordStat, regionsKey, save, shareText, todayKey } from './lib/game'

// Đọc lựa chọn khu vực đã lưu (tương thích với bản cũ chỉ lưu 1 khu vực)
function loadRegions() {
  const saved = load('dn_regions', null)
  if (Array.isArray(saved)) {
    const valid = REGION_KEYS.filter((r) => saved.includes(r))
    if (valid.length) return valid
  }
  const old = load('dn_region', 'ALL')
  return old === 'ALL' || !REGION_KEYS.includes(old) ? REGION_KEYS : [old]
}

export default function App() {
  const [screen, setScreen] = useState('lobby') // lobby | pre | play | reveal | summary
  const [regions, setRegionsState] = useState(loadRegions)
  const [matchLen, setMatchLenState] = useState(() => {
    const n = load('dn_len', 5)
    return MATCH_LENGTHS.includes(n) ? n : 5
  })
  const [mode, setMode] = useState('solo') // solo | daily
  const [queue, setQueue] = useState([])
  const [idx, setIdx] = useState(0)
  const [rounds, setRounds] = useState([])
  const [toast, setToast] = useState('')
  const [help, setHelp] = useState(() => !load('dn_seen_help', false))
  const closeHelp = () => {
    setHelp(false)
    save('dn_seen_help', true)
  }

  const score = rounds.reduce((s, r) => s + r.points, 0)
  const song = queue[idx]

  const setRegions = (list) => {
    setRegionsState(list)
    save('dn_regions', list)
  }
  const setMatchLen = (n) => {
    setMatchLenState(n)
    save('dn_len', n)
  }

  const start = (m) => {
    setMode(m)
    setQueue(m === 'daily' ? [pickDaily(regions)] : pickMatch(regions, matchLen))
    setIdx(0)
    setRounds([])
    setScreen('pre')
  }

  const toLobby = () => {
    engine.stop()
    setScreen('lobby')
  }

  const onCountdownDone = useCallback(() => setScreen('play'), [])

  const onFinish = (round) => {
    recordStat(round.song, round.solvedAt)
    if (mode === 'daily') {
      const d = load('dn_daily', {})
      const key = `${todayKey()}|${regionsKey(regions)}`
      if (!d[key]) save('dn_daily', { ...d, [key]: { id: round.song.id, solvedAt: round.solvedAt } })
    }
    setRounds((r) => [...r, round])
    setScreen('reveal')
  }

  const next = () => {
    if (idx + 1 < queue.length) {
      setIdx(idx + 1)
      setScreen('pre')
    } else {
      engine.stop()
      setScreen('summary')
    }
  }

  const endMatch = () => {
    engine.stop()
    setScreen('summary')
  }

  const share = async (list) => {
    const text = shareText({ rounds: list, score: list.reduce((s, r) => s + r.points, 0), mode })
    try {
      await navigator.clipboard.writeText(text)
      setToast('Đã sao chép kết quả')
    } catch {
      window.prompt('Sao chép kết quả:', text)
    }
    setTimeout(() => setToast(''), 2200)
  }

  const progress = mode === 'daily' ? 'Bài hôm nay' : `Bài ${Math.min(idx + 1, queue.length)}/${queue.length}`

  return (
    <div className="min-h-screen">
      <TopBar
        center={screen === 'lobby' ? null : screen === 'pre' ? 'Chuẩn bị…' : screen === 'summary' ? 'Kết thúc ván' : progress}
        score={screen === 'lobby' ? null : score}
        onHome={screen === 'lobby' ? null : toLobby}
        onHelp={() => setHelp(true)}
      />

      {screen === 'lobby' && (
        <Lobby
          regions={regions}
          setRegions={setRegions}
          matchLen={matchLen}
          setMatchLen={setMatchLen}
          onDaily={() => start('daily')}
          onSolo={() => start('solo')}
          onHelp={() => setHelp(true)}
        />
      )}
      {screen === 'pre' && song && <PreRound key={`pre-${idx}`} song={song} onDone={onCountdownDone} onEnd={endMatch} />}
      {screen === 'play' && song && <Game key={`game-${idx}`} song={song} onFinish={onFinish} onEnd={endMatch} />}
      {screen === 'reveal' && rounds.length > 0 && (
        <Reveal
          key={`rev-${idx}`}
          round={rounds[rounds.length - 1]}
          isLast={idx + 1 >= queue.length}
          onNext={next}
          onShare={() => share([rounds[rounds.length - 1]])}
          onEnd={endMatch}
        />
      )}
      {screen === 'summary' && (
        <Summary
          rounds={rounds}
          total={queue.length}
          mode={mode}
          onAgain={() => start(mode === 'daily' ? 'solo' : mode)}
          onLobby={toLobby}
          onShare={() => share(rounds)}
        />
      )}
      <HelpModal open={help} onClose={closeHelp} />
      <Toast text={toast} />
    </div>
  )
}
