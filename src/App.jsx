import { useCallback, useEffect, useState } from 'react'
import ChallengeIntro from './components/ChallengeIntro'
import Game from './components/Game'
import Leaderboard from './components/Leaderboard'
import Lobby from './components/Lobby'
import PartySetup from './components/PartySetup'
import PreRound from './components/PreRound'
import ReportModal from './components/ReportModal'
import Reveal from './components/Reveal'
import StatsPage from './components/StatsPage'
import Summary from './components/Summary'
import ThemePicker from './components/ThemePicker'
import { HelpModal, Toast, TopBar } from './components/ui'
import { engine } from './lib/audioEngine'
import { clearChallengeHash, readChallenge } from './lib/challenge'
import { MATCH_LENGTHS } from './lib/constants'
import { FILM_DAILY_KEY, FILM_STATS_KEY, pickFilmDaily, pickFilmMatch, pickFilmsFromList, toGroupList } from './lib/films'
import { recordMatch } from './lib/history'
import { poolKeyOf } from './lib/pools'
import { REGION_KEYS, load, pickDaily, pickFromList, pickMatch, recordStat, regionsKey, save, shareText, toDifficulty, todayKey } from './lib/game'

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

/**
 * session = {
 *   kind: 'song' | 'film',
 *   mode: 'solo' | 'daily' | 'theme' | 'party' | 'challenge',
 *   queue, total,
 *   label?   (tên chủ đề), theme? (để chơi lại cùng chủ đề),
 *   players? (chơi nhóm: ['An','Bình'], lượt i thuộc người i % số người), per?,
 *   challenge? ({ name, score, results }) — kết quả người gửi link để so sánh
 * }
 */
export default function App() {
  const [screen, setScreen] = useState(() => (readChallenge() ? 'challenge' : 'lobby'))
  const [incoming, setIncoming] = useState(() => readChallenge())
  const [regions, setRegionsState] = useState(loadRegions)
  const [matchLen, setMatchLenState] = useState(() => {
    const n = load('dn_len', 5)
    return MATCH_LENGTHS.includes(n) ? n : 5
  })
  const [difficulty, setDifficultyState] = useState(() => toDifficulty(load('dn_diff', 'normal')))
  const [fgroups, setFgroupsState] = useState(() => toGroupList(load('dn_fgroups', ['VN'])))
  const [kind, setKindState] = useState(() => (load('dn_game', 'song') === 'film' ? 'film' : 'song'))
  const [session, setSession] = useState(null)
  const [idx, setIdx] = useState(0)
  const [rounds, setRounds] = useState([])
  const [toast, setToast] = useState('')
  const [party, setParty] = useState(false)
  const [report, setReport] = useState(null) // bài/phim đang báo lỗi
  const [help, setHelp] = useState(() => !load('dn_seen_help', false) && !readChallenge())
  const closeHelp = () => {
    setHelp(false)
    save('dn_seen_help', true)
  }

  const showToast = useCallback((text) => {
    setToast(text)
    setTimeout(() => setToast((t) => (t === text ? '' : t)), 2400)
  }, [])

  // Mở link thách đấu khi web đang mở sẵn (dán link vào cùng tab)
  useEffect(() => {
    const onHash = () => {
      const ch = readChallenge()
      if (ch) {
        engine.stop()
        setIncoming(ch)
        setScreen('challenge')
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const queue = session?.queue ?? []
  const song = queue[idx]
  const sKind = session?.kind ?? kind
  const isFilm = sKind === 'film'
  const player = session?.players ? session.players[idx % session.players.length] : null
  const score = session?.players
    ? rounds.filter((r) => r.player === idx % session.players.length).reduce((s, r) => s + r.points, 0)
    : rounds.reduce((s, r) => s + r.points, 0)

  const persist = (key, setter) => (v) => {
    setter(v)
    save(key, v)
  }
  const setRegions = persist('dn_regions', setRegionsState)
  const setFgroups = persist('dn_fgroups', setFgroupsState)
  const setKind = persist('dn_game', setKindState)
  const setMatchLen = persist('dn_len', setMatchLenState)
  const setDifficulty = persist('dn_diff', setDifficultyState)

  const begin = (s) => {
    engine.stop()
    if (!s.queue.length) return showToast('Không đủ bài để bắt đầu')
    setSession({ ...s, total: s.queue.length })
    setIdx(0)
    setRounds([])
    setScreen('pre')
  }

  const startSolo = (k = kind) =>
    begin({ kind: k, mode: 'solo', queue: k === 'film' ? pickFilmMatch(fgroups, matchLen, difficulty) : pickMatch(regions, matchLen, difficulty) })
  const startDaily = () => begin({ kind, mode: 'daily', queue: [kind === 'film' ? pickFilmDaily(fgroups) : pickDaily(regions)] })
  const startTheme = (theme) =>
    begin({
      kind,
      mode: 'theme',
      label: theme.label,
      theme,
      queue: kind === 'film' ? pickFilmsFromList(theme.items, matchLen) : pickFromList(theme.items, matchLen),
    })
  const startParty = ({ players, per }) => {
    setParty(false)
    const n = players.length * per
    begin({
      kind,
      mode: 'party',
      players,
      per,
      queue: kind === 'film' ? pickFilmMatch(fgroups, n, difficulty) : pickMatch(regions, n, difficulty),
    })
  }
  const acceptChallenge = () => {
    const ch = incoming
    clearChallengeHash()
    setIncoming(null)
    if (!ch) return setScreen('lobby')
    setKind(ch.kind)
    begin({ kind: ch.kind, mode: 'challenge', label: ch.label, queue: ch.queue, challenge: ch })
  }

  const toLobby = () => {
    engine.stop()
    if (screen === 'challenge') {
      clearChallengeHash()
      setIncoming(null)
    }
    setScreen('lobby')
  }

  const onCountdownDone = useCallback(() => setScreen('play'), [])

  const onFinish = (round) => {
    const s = session
    if (s.mode !== 'party') {
      if (s.kind === 'film') recordStat(round.song.film, round.solvedAt, FILM_STATS_KEY)
      else recordStat(round.song, round.solvedAt)
    }
    if (s.mode === 'daily') {
      const d = load('dn_daily', {})
      const key = s.kind === 'film' ? FILM_DAILY_KEY(fgroups) : `${todayKey()}|${regionsKey(regions)}`
      if (!d[key]) save('dn_daily', { ...d, [key]: { id: round.song.id, solvedAt: round.solvedAt } })
    }
    const r = s.players ? { ...round, player: idx % s.players.length } : round
    setRounds((list) => [...list, r])
    setScreen('reveal')
  }

  const toSummary = (list = rounds) => {
    engine.stop()
    if (session.mode !== 'party') recordMatch({ kind: session.kind, mode: session.mode, rounds: list, total: session.total, difficulty })
    setScreen('summary')
  }

  const next = () => {
    if (idx + 1 < queue.length) {
      setIdx(idx + 1)
      setScreen('pre')
    } else toSummary()
  }

  const again = () => {
    const s = session
    if (s.mode === 'theme') return startTheme(s.theme)
    if (s.mode === 'party') return startParty({ players: s.players, per: s.per })
    startSolo(s.kind)
  }

  const shareOne = async (round) => {
    const text = shareText({ rounds: [round], score: round.points, mode: session.mode, kind: session.kind })
    try {
      await navigator.clipboard.writeText(text)
      showToast('Đã sao chép kết quả')
    } catch {
      window.prompt('Sao chép kết quả:', text)
    }
  }

  const unit = isFilm ? 'Phim' : 'Bài'
  const progress = !session
    ? ''
    : session.mode === 'daily'
      ? `${unit} hôm nay`
      : player
        ? `${player} · ${Math.min(idx + 1, queue.length)}/${queue.length}`
        : `${unit} ${Math.min(idx + 1, queue.length)}/${queue.length}`
  const inGame = ['pre', 'play', 'reveal', 'summary'].includes(screen)

  return (
    <div className="min-h-screen">
      <TopBar
        center={!inGame ? null : screen === 'pre' ? (player ? `Lượt của ${player}` : 'Chuẩn bị…') : screen === 'summary' ? 'Kết thúc ván' : progress}
        score={inGame && screen !== 'summary' ? score : null}
        onHome={screen === 'lobby' ? null : toLobby}
        onHelp={() => setHelp(true)}
      />

      {screen === 'lobby' && (
        <Lobby
          kind={kind}
          setKind={setKind}
          regions={regions}
          setRegions={setRegions}
          fgroups={fgroups}
          setFgroups={setFgroups}
          matchLen={matchLen}
          setMatchLen={setMatchLen}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          onDaily={startDaily}
          onSolo={() => startSolo()}
          onThemes={() => setScreen('themes')}
          onParty={() => setParty(true)}
          onStats={() => setScreen('stats')}
          onBoard={() => setScreen('board')}
          onHelp={() => setHelp(true)}
        />
      )}
      {screen === 'challenge' && incoming && <ChallengeIntro challenge={incoming} onAccept={acceptChallenge} onLater={toLobby} />}
      {screen === 'themes' && <ThemePicker kind={kind} matchLen={matchLen} onPick={startTheme} onBack={toLobby} />}
      {screen === 'stats' && <StatsPage kind={kind} onBack={toLobby} />}
      {screen === 'board' && <Leaderboard kind={kind} regions={regions} fgroups={fgroups} matchLen={matchLen} onBack={toLobby} />}

      {screen === 'pre' && song && (
        <PreRound key={`pre-${idx}`} song={song} kind={sKind} player={player} onDone={onCountdownDone} onEnd={() => toSummary()} />
      )}
      {screen === 'play' && song && (
        <Game key={`game-${idx}`} song={song} kind={sKind} onFinish={onFinish} onEnd={() => toSummary()} onReport={() => setReport(song)} />
      )}
      {screen === 'reveal' && rounds.length > 0 && (
        <Reveal
          key={`rev-${idx}`}
          round={rounds[rounds.length - 1]}
          kind={sKind}
          player={player}
          isLast={idx + 1 >= queue.length}
          onNext={next}
          onShare={() => shareOne(rounds[rounds.length - 1])}
          onEnd={() => toSummary()}
          onReport={() => setReport(rounds[rounds.length - 1].song)}
        />
      )}
      {screen === 'summary' && session && (
        <Summary
          rounds={rounds}
          session={session}
          poolKey={poolKeyOf(session.kind, regions, fgroups)}
          difficulty={difficulty}
          onAgain={again}
          onLobby={toLobby}
          onToast={showToast}
        />
      )}
      <PartySetup open={party} onClose={() => setParty(false)} kind={kind} onStart={startParty} />
      <ReportModal open={!!report} onClose={() => setReport(null)} kind={sKind} item={report} onToast={showToast} />
      <HelpModal open={help} kind={sKind} onClose={closeHelp} />
      <Toast text={toast} />
    </div>
  )
}
