// AUDIO ENGINE
// - Phát nhạc thật qua YouTube IFrame Player API (khung video ẩn, điều khiển bằng UI riêng)
// - Bộ đếm 20ms tự động pause + tua về đầu đoạn khi chạm đúng mốc giây đang mở khóa
// - Tự động chuyển sang iTunes Search API (preview 30s .m4a) khi YouTube lỗi (101/150/100/…) hoặc bị chặn
import { useSyncExternalStore } from 'react'
import { findItunesPreview } from './itunes'

const TICK_MS = 20
const STOP_EARLY = 0.05 // trừ hao độ trễ postMessage -> iframe
const YT_TIMEOUT = 9000

let ytApiPromise = null
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (ytApiPromise) return ytApiPromise
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      prev?.()
      resolve(window.YT)
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.async = true
    s.onerror = () => {
      ytApiPromise = null
      reject(new Error('Không tải được YouTube IFrame API'))
    }
    document.head.appendChild(s)
  })
  return ytApiPromise
}

const withTimeout = (p, ms, msg) =>
  Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))])

const YT_ERRORS = {
  2: 'Tham số video không hợp lệ',
  5: 'Lỗi trình phát HTML5',
  100: 'Video không tồn tại / bị xoá',
  101: 'Chủ sở hữu chặn phát nhúng',
  150: 'Chủ sở hữu chặn phát nhúng',
  153: 'Thiếu thông tin referrer',
}

class AudioEngine {
  state = {
    status: 'idle', // idle | loading | ready | error
    source: null, // 'youtube' | 'itunes'
    playing: false,
    elapsed: 0,
    limit: 0,
    muted: localStorage.getItem('dn_muted') === '1',
    cover: null,
    note: null, // lý do fallback
  }
  listeners = new Set()
  yt = null
  ytReady = false
  audio = null
  song = null
  loadToken = 0
  pendingYT = null
  segment = null
  timer = null

  subscribe = (fn) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  getState = () => this.state
  set(patch) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((fn) => fn(this.state))
  }

  /* ---------------- LOAD ---------------- */
  async load(song) {
    const token = ++this.loadToken
    this.stop(false)
    this.song = song
    this.set({ status: 'loading', source: null, cover: song.coverUrl, note: null, elapsed: 0, playing: false })
    try {
      await withTimeout(this.cueYouTube(song), YT_TIMEOUT, 'YouTube phản hồi quá lâu')
      if (token !== this.loadToken) return
      this.set({ status: 'ready', source: 'youtube' })
      this.runQueued()
    } catch (err) {
      if (token !== this.loadToken) return
      await this.useFallback(token, err.message)
    }
  }

  async cueYouTube(song) {
    const YT = await loadYouTubeApi()
    return new Promise((resolve, reject) => {
      this.pendingYT = { resolve, reject, id: song.youtubeId }
      if (!this.yt) {
        const host = document.createElement('div')
        host.setAttribute('aria-hidden', 'true')
        Object.assign(host.style, {
          position: 'fixed', right: '0', bottom: '0', width: '200px', height: '200px',
          opacity: '0.01', pointerEvents: 'none', zIndex: '-1', overflow: 'hidden',
        })
        const el = document.createElement('div')
        host.appendChild(el)
        document.body.appendChild(host)
        this.yt = new YT.Player(el, {
          width: 200,
          height: 200,
          videoId: song.youtubeId,
          playerVars: {
            autoplay: 0, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3, rel: 0,
            playsinline: 1, start: Math.floor(song.startTime), origin: window.location.origin,
          },
          events: {
            onReady: () => {
              this.ytReady = true
              if (this.state.muted) this.yt.mute()
              this.resolveYT()
            },
            onStateChange: (e) => this.onYTState(e.data),
            onError: (e) => this.onYTError(e.data),
          },
        })
      } else if (this.ytReady) {
        this.yt.cueVideoById({ videoId: song.youtubeId, startSeconds: song.startTime })
      } else {
        // player đang khởi tạo: onReady sẽ resolve; nạp video mới khi sẵn sàng
        const prev = this.pendingYT
        this.pendingYT = {
          ...prev,
          resolve: () => {
            this.yt.cueVideoById({ videoId: song.youtubeId, startSeconds: song.startTime })
            this.pendingYT = { resolve, reject, id: song.youtubeId }
          },
        }
      }
    })
  }

  resolveYT() {
    const p = this.pendingYT
    if (p) {
      this.pendingYT = null
      p.resolve()
    }
  }

  onYTState(s) {
    const YT = window.YT
    if (s === YT.PlayerState.CUED) this.resolveYT()
    if (s === YT.PlayerState.ENDED && this.segment && this.state.source === 'youtube') this.finishSegment()
  }

  onYTError(code) {
    const msg = `YouTube lỗi ${code}: ${YT_ERRORS[code] ?? 'không xác định'}`
    if (this.pendingYT) {
      const p = this.pendingYT
      this.pendingYT = null
      p.reject(new Error(msg))
      return
    }
    // Lỗi phát sinh khi đang phát -> chuyển nguồn và phát lại đoạn hiện tại
    if (this.state.source === 'youtube') {
      const seg = this.segment
      this.clearTimer()
      this.segment = null
      this.useFallback(this.loadToken, msg).then(() => {
        if (seg) this.playSegment(seg.limit, seg.onEnd)
      })
    }
  }

  async useFallback(token, reason) {
    try { this.yt?.stopVideo?.() } catch { /* ignore */ }
    this.set({ status: 'loading', source: 'itunes', note: `${reason} → chuyển sang iTunes preview` })
    const hit = await findItunesPreview(this.song)
    if (token !== this.loadToken) return
    if (!hit) {
      this.queued = null
      this.set({ status: 'error', note: `${reason}. Không tìm thấy bản preview trên iTunes.` })
      return
    }
    if (!this.audio) {
      this.audio = new Audio()
      this.audio.preload = 'auto'
      this.audio.addEventListener('ended', () => this.segment && this.finishSegment())
    }
    this.audio.src = hit.previewUrl
    this.audio.muted = this.state.muted
    this.audio.load()
    this.set({ status: 'ready', source: 'itunes', cover: hit.artworkUrl || this.song.coverUrl })
    this.runQueued()
  }

  /* ---------------- PLAYBACK ---------------- */
  // Phát từ đầu đoạn (startTime) trong `limit` giây rồi tự dừng + tua về đầu
  playSegment(limit, onEnd) {
    this.clearTimer()
    this.segment = { limit, onEnd, started: false }
    this.set({ playing: true, elapsed: 0, limit })
    if (this.state.status !== 'ready') {
      this.queued = { limit, onEnd }
      return
    }
    this.queued = null
    if (this.state.source === 'youtube') {
      this.yt.seekTo(this.song.startTime, true)
      this.yt.playVideo()
    } else {
      this.audio.currentTime = 0
      this.audio.play().catch(() => this.stop())
    }
    this.timer = setInterval(this.tick, TICK_MS)
  }

  runQueued() {
    if (this.queued) {
      const { limit, onEnd } = this.queued
      this.queued = null
      this.playSegment(limit, onEnd)
    }
  }

  currentElapsed() {
    if (this.state.source === 'youtube') return (this.yt.getCurrentTime?.() ?? 0) - this.song.startTime
    return this.audio.currentTime
  }

  isActuallyPlaying() {
    if (this.state.source === 'youtube') return this.yt.getPlayerState?.() === window.YT.PlayerState.PLAYING
    return !this.audio.paused
  }

  tick = () => {
    const seg = this.segment
    if (!seg) return this.clearTimer()
    const t = this.currentElapsed()
    if (!seg.started && this.isActuallyPlaying() && t > -0.5 && t < seg.limit) seg.started = true
    if (!seg.started) return
    if (t >= seg.limit - STOP_EARLY) return this.finishSegment()
    this.set({ elapsed: Math.max(0, t) })
  }

  finishSegment() {
    const seg = this.segment
    this.halt()
    this.set({ playing: false, elapsed: seg ? seg.limit : 0 })
    seg?.onEnd?.()
  }

  halt() {
    this.clearTimer()
    this.segment = null
    try {
      if (this.state.source === 'youtube' && this.yt) {
        this.yt.pauseVideo()
        this.yt.seekTo(this.song.startTime, true)
      } else if (this.audio) {
        this.audio.pause()
        this.audio.currentTime = 0
      }
    } catch { /* player chưa sẵn sàng */ }
  }

  stop(emit = true) {
    this.queued = null
    this.halt()
    if (emit) this.set({ playing: false, elapsed: 0 })
  }

  clearTimer() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  setMuted(muted) {
    localStorage.setItem('dn_muted', muted ? '1' : '0')
    try {
      if (this.yt && this.ytReady) {
        if (muted) this.yt.mute()
        else this.yt.unMute()
      }
    } catch { /* ignore */ }
    if (this.audio) this.audio.muted = muted
    this.set({ muted })
  }
}

export const engine = new AudioEngine()

export function useEngine() {
  return useSyncExternalStore(engine.subscribe, engine.getState)
}
