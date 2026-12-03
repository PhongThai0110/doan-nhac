import { MATCH_LENGTHS, REGIONS } from "../lib/constants";
import {
  FILM_DAILY_KEY,
  FILM_GROUPS,
  FILM_GROUP_KEYS,
  filmsOf,
  filmsOfGroup,
  trackCountOf,
} from "../lib/films";
import {
  ALL_SONGS,
  DIFFICULTIES,
  REGION_KEYS,
  load,
  regionsKey,
  songsOf,
  todayKey,
} from "../lib/game";
import { ONLINE } from "../lib/online";
import { useInstall } from "../lib/pwa";
import {
  IconArrowRight,
  IconCalendar,
  IconChart,
  IconCheck,
  IconDownload,
  IconFilm,
  IconLayers,
  IconMusic,
  IconShuffle,
  IconTrophy,
  IconUsers,
} from "./icons";
import { Segmented, Wordmark } from "./ui";

const GAMES = [
  { key: "song", label: "Đoán bài hát", Icon: IconMusic },
  { key: "film", label: "Đoán phim", Icon: IconFilm },
];

/**
 * Chọn nhiều mục (khu vực bài hát / nhóm phim):
 * - "Tất cả" bật lại toàn bộ.
 * - Khi đang ở "Tất cả", chạm một mục sẽ chỉ chọn riêng mục đó (nhanh hơn bỏ chọn từng cái).
 * - Sau đó mỗi lần chạm là bật/tắt; luôn giữ lại ít nhất 1 mục.
 */
const makeToggle = (all, current, set) => (key) => {
  if (key === "ALL") return set(all);
  if (current.length === all.length) return set([key]);
  if (current.includes(key)) {
    if (current.length > 1) set(current.filter((r) => r !== key));
  } else {
    set(all.filter((r) => r === key || current.includes(r)));
  }
};

function Chip({ active, onClick, title, sub }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`relative rounded-xl border px-1 py-2.5 text-center transition-colors ${
        active
          ? "border-coral/70 bg-coral/[.12] text-ink"
          : "border-white/[.07] bg-night-950/60 text-ink-muted hover:border-white/20 hover:text-ink"
      }`}
    >
      {active && (
        <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-coral text-white ring-2 ring-night-800">
          <IconCheck size={10} strokeWidth={3.5} />
        </span>
      )}
      <span className="block whitespace-nowrap text-[13px] font-bold">{title}</span>
      <span className="block text-[11px] tabular-nums text-ink-faint">{sub}</span>
    </button>
  );
}

/** Kho phim (chế độ Đoán phim): chọn 1 hoặc nhiều nhóm Việt Nam / Nhật người đóng / Nhật anime / Hàn Quốc / Trung Quốc */
function FilmPool({ groups, setGroups }) {
  const allOn = groups.length === FILM_GROUP_KEYS.length;
  const toggle = makeToggle(FILM_GROUP_KEYS, groups, setGroups);
  const pool = filmsOf(groups);
  return (
    <section className="mt-6" aria-label="Chọn kho phim">
      <div className="flex items-baseline justify-between gap-3">
        <p className="label">Kho phim</p>
        <p className="text-xs text-ink-faint">
          <span className="tabular-nums">{pool.length}</span> phim ·{" "}
          <span className="tabular-nums">{trackCountOf(pool)}</span> bài OST
        </p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        <Chip
          active={allOn}
          onClick={() => toggle("ALL")}
          title="Tất cả"
          sub={`${filmsOf(FILM_GROUP_KEYS).length} phim`}
        />
        {FILM_GROUPS.map((g) => (
          <Chip
            key={g.key}
            active={!allOn && groups.includes(g.key)}
            onClick={() => toggle(g.key)}
            title={g.label}
            sub={`${filmsOfGroup(g.key).length} phim`}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-faint">
        Chạm để chọn 1 hoặc nhiều nhóm, phim được chia đều giữa các nhóm đã
        chọn. Phim Việt có OST trên 3 triệu lượt xem, phim Nhật, Hàn, Trung
        (gồm cả Đài Loan) trên 20 triệu.
        Sai từ lần 2 sẽ có gợi ý dần.
      </p>
    </section>
  );
}

export default function Lobby({
  kind,
  setKind,
  regions,
  setRegions,
  fgroups,
  setFgroups,
  matchLen,
  setMatchLen,
  difficulty,
  setDifficulty,
  onDaily,
  onSolo,
  onThemes,
  onParty,
  onStats,
  onBoard,
  onHelp,
}) {
  const install = useInstall();
  const isFilm = kind === "film";
  const allOn = regions.length === REGION_KEYS.length;
  const daily = load("dn_daily", {})[
    isFilm ? FILM_DAILY_KEY(fgroups) : `${todayKey()}|${regionsKey(regions)}`
  ];
  const poolSize = songsOf(regions).length;

  const toggle = makeToggle(REGION_KEYS, regions, setRegions);

  return (
    <main className="mx-auto flex min-h-[calc(100vh-56px)] w-full max-w-xl flex-col px-4 pb-10 pt-10 sm:pt-14">
      <section className="animate-rise text-center">
        <h1>
          <Wordmark className="text-5xl sm:text-6xl" />
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-base text-ink-muted">
          {isFilm
            ? "Nghe nhạc phim 1 giây là biết phim gì? Đoán sai được nghe dài hơn ♪"
            : "Nghe 1 giây là biết bài gì? Đoán sai được nghe dài hơn ♪"}
        </p>
      </section>

      <div
        role="tablist"
        aria-label="Chế độ chơi"
        className="mt-8 grid grid-cols-2 gap-1 rounded-2xl bg-night-950/70 p-1"
      >
        {GAMES.map(({ key, label, Icon }) => {
          const active = key === kind;
          return (
            <button
              key={key}
              role="tab"
              aria-selected={active}
              onClick={() => setKind(key)}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-colors ${
                active
                  ? "bg-coral text-white shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon size={17} /> {label}
            </button>
          );
        })}
      </div>

      {isFilm ? (
        <FilmPool groups={fgroups} setGroups={setFgroups} />
      ) : (
        <section className="mt-6" aria-label="Chọn kho nhạc">
          <div className="flex items-baseline justify-between gap-3">
            <p className="label">Kho nhạc</p>
            <p className="text-xs text-ink-faint">
              {allOn ? "Tất cả khu vực" : `${regions.length} khu vực`} ·{" "}
              <span className="tabular-nums">{poolSize}</span> bài
            </p>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {REGIONS.map((r) => (
              <Chip
                key={r.key}
                active={r.key === "ALL" ? allOn : !allOn && regions.includes(r.key)}
                onClick={() => toggle(r.key)}
                title={r.key === "ALL" ? "Tất cả" : r.label}
                sub={`${songsOf(r.key).length} bài`}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-faint">
            Chạm để chọn 1 hoặc nhiều khu vực, bài sẽ được chia đều giữa các khu
            vực đã chọn.
          </p>
        </section>
      )}

      <section className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Thiết lập ván">
        <div>
          <p className="label">{isFilm ? "Số phim mỗi ván" : "Số bài mỗi ván"}</p>
          <div className="mt-2">
            <Segmented
              label={isFilm ? "Số phim mỗi ván" : "Số bài mỗi ván"}
              options={MATCH_LENGTHS.map((n) => ({ value: n, label: `${n} ${isFilm ? "phim" : "bài"}` }))}
              value={matchLen}
              onChange={setMatchLen}
            />
          </div>
        </div>
        <div>
          <p className="label">Độ khó</p>
          <div className="mt-2">
            <Segmented
              label="Độ khó"
              options={DIFFICULTIES.map((d) => ({ value: d.key, label: d.label }))}
              value={difficulty}
              onChange={setDifficulty}
            />
          </div>
        </div>
        <p className="-mt-2 text-xs text-ink-faint sm:col-span-2">
          {difficulty === "easy"
            ? `Dễ: chỉ lấy 40% ${isFilm ? "phim" : "bài"} nhiều lượt xem nhất của từng khu vực${isFilm ? ", phát bài OST nổi tiếng nhất" : ""}.`
            : difficulty === "hard"
              ? `Khó: chỉ lấy nửa ${isFilm ? "phim" : "bài"} ít lượt xem hơn của từng khu vực.`
              : `Thường: trộn tất cả ${isFilm ? "phim" : "bài"} trong kho đã chọn.`}{" "}
          Độ khó áp dụng cho chơi một mình và chơi nhóm.
        </p>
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
            <span className="block text-sm text-white/80">
              Ván {matchLen} {isFilm ? "phim" : "bài"} liên tiếp, cộng dồn điểm
            </span>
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
            <span className="block text-base font-bold">
              {isFilm ? "Phim hôm nay" : "Bài hôm nay"}
            </span>
            <span className="block text-sm text-ink-muted">
              {isFilm
                ? "1 phim cố định mỗi ngày cho mọi người"
                : "1 bài cố định mỗi ngày cho mọi người"}
            </span>
          </span>
          {daily ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-good/15 px-2.5 py-1 text-xs font-bold text-good">
              <IconCheck size={14} /> Đã chơi
            </span>
          ) : (
            <IconArrowRight className="text-ink-muted transition-transform group-hover:translate-x-0.5" />
          )}
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onThemes}
            className="flex flex-col items-start gap-2 rounded-2xl border border-white/[.08] bg-night-700 p-4 text-left transition-colors hover:bg-night-600"
          >
            <IconLayers size={22} className="text-coral" />
            <span>
              <span className="block text-[15px] font-bold">Theo chủ đề</span>
              <span className="block text-xs text-ink-muted">
                {isFilm ? "Theo thể loại, đạo diễn" : "Một ca sĩ hoặc tự chọn"}
              </span>
            </span>
          </button>
          <button
            onClick={onParty}
            className="flex flex-col items-start gap-2 rounded-2xl border border-white/[.08] bg-night-700 p-4 text-left transition-colors hover:bg-night-600"
          >
            <IconUsers size={22} className="text-coral" />
            <span>
              <span className="block text-[15px] font-bold">Chơi nhóm</span>
              <span className="block text-xs text-ink-muted">2–4 người chuyền máy</span>
            </span>
          </button>
        </div>
      </section>

      <nav className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold text-ink-muted" aria-label="Khác">
        <button onClick={onHelp} className="hover:text-ink">
          Cách chơi
        </button>
        <button onClick={onStats} className="inline-flex items-center gap-1.5 hover:text-ink">
          <IconChart size={16} /> Thống kê
        </button>
        {ONLINE && (
          <button onClick={onBoard} className="inline-flex items-center gap-1.5 hover:text-ink">
            <IconTrophy size={16} /> Bảng xếp hạng
          </button>
        )}
        {install.canInstall && (
          <button onClick={install.install} className="inline-flex items-center gap-1.5 text-coral hover:text-coral-400">
            <IconDownload size={16} /> Cài ứng dụng
          </button>
        )}
      </nav>
      {install.iosHint && (
        <p className="mt-2 text-center text-xs text-ink-faint">
          Cài như ứng dụng trên iPhone: bấm nút Chia sẻ của Safari → “Thêm vào MH chính”.
        </p>
      )}

      <p className="mt-auto pt-10 text-center text-xs text-ink-faint">
        {isFilm
          ? `${filmsOf(FILM_GROUP_KEYS).length} phim · ${trackCountOf(filmsOf(FILM_GROUP_KEYS))} bài OST · lượt xem đối chiếu trên YouTube ngày 28/11/2026`
          : `${ALL_SONGS.length} bài · lượt xem đối chiếu trực tiếp trên YouTube ngày 26/11/2026`}
      </p>
    </main>
  );
}
