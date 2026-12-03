// Nhãn hiển thị cho tổ hợp khu vực / nhóm phim (dùng ở bảng xếp hạng)
import { REGIONS } from './constants'
import { FILM_GROUPS, groupsKey } from './films'
import { regionsKey } from './game'

/** "VN+KR" → "Việt Nam, Hàn Quốc"; tất cả → "Tất cả" */
export function poolLabel(kind, pool) {
  const keys = pool.split('+')
  if (kind === 'film') {
    if (keys.length === FILM_GROUPS.length) return 'Tất cả phim'
    return keys.map((k) => FILM_GROUPS.find((g) => g.key === k)?.label ?? k).join(', ')
  }
  if (keys.length === REGIONS.length - 1) return 'Tất cả khu vực'
  return keys.map((k) => REGIONS.find((r) => r.key === k)?.short ?? k).join(' · ')
}

export const poolKeyOf = (kind, regions, fgroups) => (kind === 'film' ? groupsKey(fgroups) : regionsKey(regions))

