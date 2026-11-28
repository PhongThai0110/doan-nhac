// Mốc thời gian mở khóa (giây) và điểm tương ứng nếu đoán đúng ở lượt đó
export const STEPS = [1, 2, 4, 7, 11, 16]
export const POINTS = [100, 80, 60, 40, 25, 15]
export const MAX_SECONDS = STEPS[STEPS.length - 1]
// Số bài mỗi ván ở chế độ Chơi một mình
export const MATCH_LENGTHS = [5, 8, 10]
// Tự động phát đoạn dài hơn sau khi bỏ qua / đoán sai
export const AUTOPLAY_ON_UNLOCK = true
// Độ dài đoạn nghe lại ở màn công bố đáp án
export const REVEAL_LISTEN_SECONDS = 30

export const REGIONS = [
  { key: 'ALL', label: 'Tất cả', short: 'Tất cả', sub: 'VN · KR · CN · JP · US-UK' },
  { key: 'VN', label: 'Việt Nam', short: 'VN', sub: '> 10M views' },
  { key: 'KR', label: 'Hàn Quốc', short: 'KR', sub: '> 50M views' },
  { key: 'CN', label: 'Trung Quốc', short: 'CN', sub: '> 50M views' },
  { key: 'JP', label: 'Nhật Bản', short: 'JP', sub: '> 50M views' },
  { key: 'US', label: 'US-UK', short: 'US-UK', sub: '> 50M views' },
]

export const VIEW_THRESHOLDS = { VN: 10_000_000, KR: 50_000_000, CN: 50_000_000, JP: 50_000_000, US: 50_000_000 }

export const regionInfo = (key) => REGIONS.find((r) => r.key === key) ?? REGIONS[0]

export const fmtTime = (s) => {
  const t = Math.max(0, Math.floor(s))
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
