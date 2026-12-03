# 🎵 Đoán Nhạc

Game đoán tên bài hát kiểu Heardle / Songless: nghe 1 giây là biết bài gì? Đoán sai thì được nghe dài hơn ♪

## Khởi chạy

Cần Node.js 18 trở lên.

```bash
npm install
npm run dev        # mở http://localhost:5173
```

Build bản production: `npm run build`, rồi `npm run preview` để xem thử.

> Nên mở bằng Chrome, Edge hoặc Firefox qua `http://localhost` (không mở file `index.html` trực tiếp), vì YouTube cần referrer hợp lệ để phát video nhúng.

## Cấu trúc

```
src/
  data/songs.json          kho 854 bài (VN 217 · KR 151 · CN 53 · JP 149 · US-UK 284)
  lib/audioEngine.js       YouTube IFrame API ẩn + bộ đếm 20ms + fallback iTunes
  lib/itunes.js            iTunes Search API (fetch, tự chuyển JSONP nếu bị CORS)
  lib/search.js            tìm không dấu / Hán-Hàn-Nhật / Romaji-Pinyin
  lib/game.js              chọn bài, bài hôm nay theo ngày, thống kê, chia sẻ
  lib/constants.js         mốc 1-2-4-7-11-16s, điểm 100-80-60-40-25-15
  lib/films.js             chế độ Đoán phim (kho phim, chọn phim, gợi ý dần)
  lib/themes.js            bộ chủ đề (ca sĩ, thể loại phim, đạo diễn)
  lib/challenge.js         link thách đấu (#c=…)
  lib/shareImage.js        vẽ ảnh kết quả PNG bằng canvas
  lib/history.js           lịch sử ván + tổng hợp cho trang Thống kê
  lib/online.js            bảng xếp hạng + báo lỗi qua Supabase (tuỳ chọn)
  lib/pwa.js               cài như ứng dụng (service worker + nút Cài)
  components/              Lobby, PreRound, Game, Reveal, Summary, ShareSheet, PartySetup,
                           ThemePicker, StatsPage, Leaderboard, ReportModal, ChallengeIntro, ui, icons
public/                    favicon, icon PWA, manifest.webmanifest, sw.js
scripts/                   build_films.py (+ films_jp/kr/cn.py), check_videos.mjs
supabase/schema.sql        bảng scores + reports cho bảng xếp hạng / báo lỗi
```

## Kho nhạc và cách kiểm chứng

| Khu vực | Ngưỡng | Số bài | Thấp nhất |
|---|---|---|---|
| Việt Nam | > 10 triệu | 217 | 11.0M |
| Hàn Quốc | > 50 triệu | 151 | 68.8M |
| Trung Quốc | > 50 triệu | 53 | 51.5M |
| Nhật Bản | > 50 triệu | 141 (+8 bài *Cosmic Princess Kaguya!*) | 55.2M |
| US-UK | > 50 triệu | 284 | 50.7M |

Mọi số liệu trong `songs.json` được lấy trực tiếp từ YouTube ngày **26/11/2026**:

- `viewCount`: lượt xem chính xác của đúng video có `youtubeId` đó (lấy từ trang xem video).
- Trước khi đưa vào kho, mỗi video đều được kiểm tra `playableInEmbed = true` (cho phép phát nhúng).
- `startTime`: điểm bắt đầu đoạn được tua lại nhiều nhất trên biểu đồ "Most replayed" của YouTube, thường là điệp khúc. Có 4 bài không có biểu đồ này nên lấy khoảng 28% độ dài video.
- Video không đúng bài (bản lofi, fanmade, tổng hợp, trùng tên bài khác) đã được loại thủ công; bài dưới ngưỡng bị loại, ví dụ Mojito (45M), 演員 (14M).

### Tên bài hiển thị

- **Trung Quốc**: tên tiếng Việt phổ biến nhất trên YouTube khi tìm "<tên gốc> vietsub" (vd. 告白氣球 → *Bong Bóng Tỏ Tình*, 光年之外 → *Ngàn Năm Ánh Sáng*, 年少有為 → *Niên Thiếu Hữu Vi*). Các tên Việt khác cũng hay gặp được đưa vào `altTitle` để tìm kiếm.
- **Hàn Quốc**: chữ Latin (vd. 뚜두뚜두 → *DDU-DU DDU-DU*, 빨간 맛 → *Red Flavor*).
- **Nhật Bản**: Romaji (vd. 夜に駆ける → *Yoru ni Kakeru*); bài có tên tiếng Anh gốc giữ nguyên (*Marigold*, *Idol*…).
- Tên gốc nằm ở `originalTitle`, hiện mờ bên cạnh trong gợi ý và ở màn đáp án. Ô tìm kiếm nhận cả tên mới, tên gốc, `altTitle` (Hán Việt · Pinyin · tiếng Anh / Romaji Hàn / nghĩa tiếng Anh của bài Nhật) và tên Hán Việt của ca sĩ Trung trong `artistAlt` (gõ *chau kiet luan*, *dang tu ky* đều ra).

Muốn thêm bài thì thêm object vào `songs.json` với các trường `id, title, originalTitle, altTitle, artist, region, verifiedViews, youtubeId, coverUrl, startTime`.

## Audio engine

1. Video YouTube được nạp vào một player 200×200 ẩn. Mỗi lần phát sẽ `seekTo(startTime)` rồi `playVideo()`.
2. Cứ 20ms đọc `getCurrentTime()` một lần. Khi chạm mốc đang mở (trừ khoảng 50ms cho độ trễ của iframe) thì `pauseVideo()` và tua về đầu đoạn.
3. Khi gặp lỗi `101/150` (bị chặn nhúng), `100`, `2`, `5`, `153`, hoặc YouTube quá 9 giây không phản hồi (ví dụ trình chặn quảng cáo chặn YouTube), game tự tìm bài trên iTunes. Sau đó phát file preview 30s `.m4a` bằng `<audio>` với cùng cơ chế dừng theo mốc, và dùng luôn ảnh bìa album 600×600 từ iTunes.

## Ghi chú

- Ở màn Công bố đáp án, biểu đồ phân phối là thống kê của chính bạn, lưu trong `localStorage`. Game không có máy chủ nên không có thống kê của mọi người.
- Video có kiếm tiền đôi khi chèn quảng cáo vào player nhúng. Khi đó bộ đếm chỉ bắt đầu sau khi quảng cáo kết thúc.
- Lượt xem trên YouTube luôn tăng, nên `verifiedViews` là ảnh chụp tại ngày kiểm chứng.

## Giao diện

Thiết kế tham khảo Songless (lessgames.com/songless) và Bandle (bandle.app):
- Bề mặt phẳng, một màu nhấn (cam san hô), font Be Vietnam Pro, icon SVG nét mảnh thay cho emoji.
- Thanh thời gian có mốc chỉ số giây đang mở như Songless.
- Ô đoán 4 màu: đỏ = sai, **vàng = đúng ca sĩ nhưng sai bài**, xanh = đúng, xám = bỏ qua.
- Hộp "Cách chơi" tự hiện ở lần đầu, mở lại bằng nút ? trên thanh trên cùng.

## Tuỳ chọn ván chơi

- **Kho nhạc**: chọn 1 hoặc nhiều khu vực (vd. chỉ Việt Nam + Hàn Quốc). Khi đang ở "Tất cả", chạm một khu vực sẽ chỉ chọn riêng khu vực đó; chạm tiếp để thêm/bớt. Bài trong ván được chia đều giữa các khu vực đã chọn. "Bài hôm nay" cũng cố định theo tổ hợp khu vực đã chọn.
- **Số bài mỗi ván**: 5, 8 hoặc 10 bài.
- Lựa chọn được nhớ trong trình duyệt (`localStorage`).
- Màn công bố đáp án hiển thị thống kê **riêng cho bài vừa chơi**: số lần đoán đúng / số lần gặp bài này, thời gian trung bình, và phân phối 1s–16s/✕ của bài đó.

## Bài thêm theo yêu cầu: Cosmic Princess Kaguya! (超かぐや姫!, Netflix 2026)

8 bài trong phim được thêm vào khu vực Nhật Bản (trường `collection: "Cosmic Princess Kaguya!"`). Đây là **ngoại lệ ngưỡng 50M** vì là phim mới; video lấy từ kênh chính thức 『超かぐや姫 ! 』公式:
Ex-Otogibanashi, Remember, Hoshi Furu Umi (星降る海), Watashi wa, Watashi no Koto ga Suki. (私は、わたしの事が好き。), World is Mine (CPK! Remix), Reply, ray (Cosmic Princess Kaguya! Version), Shunkan, Symphony. (瞬間、シンフォニー。). Gõ "kaguya" trong ô tìm kiếm để thấy cả 8 bài.

## Chế độ "Đoán phim" (nghe OST → đoán tên phim)

Chọn tab **Đoán phim** ở sảnh. Luật giống đoán bài (6 mốc 1/2/4/7/11/16 giây, điểm 100 → 15), khác ở chỗ:

- **Kho phim** có 5 nhóm chọn riêng hoặc gộp (như chọn khu vực bài hát): **Việt Nam**, **Nhật · Người đóng**, **Nhật · Anime**, **Hàn Quốc**, **Trung Quốc** (gồm cả phim Đài Loan, giống khu vực Trung Quốc của chế độ bài hát). Phim trong ván được chia đều giữa các nhóm đã chọn; "Phim hôm nay" cố định theo ngày + tổ hợp nhóm (lưu ở `dn_fgroups`).
- **Đáp án là tên phim**, gõ có dấu/không dấu hoặc tên tiếng Anh đều được (vd. "mat biec", "Dreamy Eyes"); phim Nhật/Hàn nhận cả tên Việt, Romaji/tiếng Anh và tên gốc (vd. "thanh guom diet quy", "kimetsu", "鬼滅の刃", "hau due mat troi", "Descendants of the Sun", "태양의 후예"). Ô tìm kiếm cố ý **không** tìm theo tên bài OST, năm hay tên đạo diễn (để các gợi ý không làm lộ đáp án).
- **Ô vàng** = đoán sai phim nhưng **cùng đạo diễn**.
- **Gợi ý dần** từ lần sai thứ 2: thể loại → năm (lần 3) → đạo diễn (lần 4); "Bỏ qua" cũng tính là một lần sai. Sửa mốc ở `HINT_FROM` trong `src/lib/films.js`.
- Mỗi lượt lấy ngẫu nhiên 1 bài OST của phim; **mỗi phim có xác suất ngang nhau**, một ván không có 2 phim cùng đạo diễn, tránh 60 phim vừa gặp.
- Thống kê lưu riêng (`dn_fstats`), "Phim hôm nay" cố định theo ngày.

Kho phim nằm ở `src/data/films.json` và được tạo bằng `python3 scripts/build_films.py` (dữ liệu phim Nhật ở `scripts/films_jp.py`, phim Hàn ở `scripts/films_kr.py`, phim Trung ở `scripts/films_cn.py`); thêm phim thì sửa script rồi chạy lại. Hiện có 190 phim / 275 bài OST (đối chiếu lượt xem ngày 28/11/2026, đều cho phép phát nhúng; bài có sẵn được dùng trong phim cũng tính là OST):

| Nhóm | Phim | Bài OST | Tiêu chí |
|---|---|---|---|
| Việt Nam | 59 (điện ảnh 42, truyền hình 9, web drama 7, hoạt hình 1) | 87 | từ 2014, OST > 3 triệu lượt xem |
| Nhật · Người đóng | 32 (drama 23, điện ảnh 9) | 35 | từ 2010, OST > 20 triệu |
| Nhật · Anime | 46 (anime TV 32, anime điện ảnh 14) | 72 | từ 2010 (theo năm bắt đầu phát sóng), OST > 20 triệu |
| Hàn Quốc | 32 (drama 31, điện ảnh 1) | 53 | từ 2010, OST > 20 triệu, chỉ tính video của kênh chính thức (hãng/nghệ sĩ/Topic) |
| Trung Quốc (gồm Đài Loan) | 21 (điện ảnh 11, truyền hình 10) | 28 | từ 2010, OST > 20 triệu, chỉ tính kênh chính thức |

Phim Nhật nhiều mùa/phần được gộp làm 1 mục (vd. Thanh Gươm Diệt Quỷ gồm cả bài của Mugen Train); dùng năm bắt đầu nên Naruto Shippuden (2007) không có trong kho. Phim điện ảnh Hàn hiếm khi có bài OST đạt ngưỡng nên nhóm Hàn gần như toàn drama (chỉ có Ditto/동감 2022); Hotel Del Luna không có video OST chính thức nào trên 20 triệu nên chưa có. Phim Trung: tên phim theo tên Việt phổ biến, đạo diễn ghi theo Hán Việt (vd. Cửu Bả Đao, Cù Hữu Ninh); nhiều phim đình đám (Hoa Thiên Cốt, Diên Hi Công Lược, Lang Gia Bảng, Hidden Love…) không có video OST chính thức đạt 20 triệu trên YouTube nên chưa có.
Các trường hợp cần lưu ý (trường `note`): "Lạc Nhau Có Phải Muôn Đời" chưa xác nhận là OST chính thức của Chờ Em Đến Ngày Mai; "Tiếng Sét Trong Mưa" sát ngưỡng; Gia Đình Là Số 1, Liên và Đạt, Ao no Hako, Asa ga Kita, Rikokatsu, Hanbun Aoi chưa rõ đạo diễn (không có ô vàng); 5 web drama của FAPtv ghi chung đạo diễn là "Ê-kíp FAPtv".

## Tính năng chơi cùng bạn bè & tiện ích

- **Link thách đấu**: cuối ván bấm *Chia sẻ → Gửi link*. Cả bộ bài/phim và kết quả của bạn nằm gọn trong phần `#c=…` của link (không cần máy chủ). Bạn bè mở link → chơi đúng bộ đó, đúng thứ tự → màn tổng kết so từng lượt và báo thắng/thua.
- **Ảnh kết quả**: *Chia sẻ* tạo ảnh PNG 1080px (điểm, ô màu từng lượt, tên bài/phim — có thể tắt để không lộ đáp án). Điện thoại mở thẳng bảng chia sẻ (Zalo, Messenger…), máy tính thì tải ảnh về.
- **Chơi nhóm**: 2–4 người chuyền tay một máy, mỗi người 2/3/5 lượt; trước mỗi lượt hiện "Chuyền máy cho …" và chờ người đó bấm *Sẵn sàng*. Cuối ván có bảng xếp hạng và ảnh bảng điểm. Ván chơi nhóm không tính vào thống kê cá nhân.
- **Theo chủ đề**: bài hát — mọi ca sĩ có từ 6 bài trở lên, hoặc tự chọn một/nhiều ca sĩ; phim — theo thể loại (Anime điện ảnh, Drama Hàn, Phim chiếu rạp Việt…) hoặc theo đạo diễn có từ 3 phim (Makoto Shinkai, Lee Eung-bok, Trấn Thành…).
- **Độ khó**: *Dễ* chỉ lấy 40% bài/phim nhiều lượt xem nhất **của từng khu vực** (phim phát bài OST nổi tiếng nhất), *Khó* lấy nửa ít lượt xem hơn, *Thường* trộn tất cả. So trong từng khu vực vì lượt xem V-Pop và K-Pop/US-UK chênh nhau rất xa. Áp dụng cho chơi một mình và chơi nhóm (không áp dụng cho Bài/Phim hôm nay).
- **Thống kê của bạn** (sảnh → *Thống kê*): số lượt, tỉ lệ đúng, thời gian TB, kỷ lục ván 5/8/10, biểu đồ số giây đoán ra, tỉ lệ đúng theo khu vực/nhóm phim, ca sĩ/đạo diễn bạn giỏi nhất, bài/phim hay sai nhất. Dữ liệu nằm trong trình duyệt (localStorage).
- **Báo lỗi bài/phim**: nút *Báo lỗi* ở màn đáp án (và khi nhạc không phát được). Có Supabase → lưu vào bảng `reports`; chưa có → mở trang tạo Issue GitHub điền sẵn (người báo cần tài khoản GitHub).
- **Cài như ứng dụng (PWA)**: Chrome/Edge/Android hiện nút *Cài ứng dụng* ở sảnh; iPhone: Safari → Chia sẻ → *Thêm vào MH chính*. Service worker chỉ lưu giao diện, nhạc vẫn cần mạng.
- **Tìm phim** không còn tìm theo tên đạo diễn (cũng như năm và tên bài OST), để gợi ý "Đạo diễn" không làm lộ đáp án.

## Bảng xếp hạng online (tuỳ chọn, Supabase miễn phí)

Chưa cấu hình thì web vẫn chạy bình thường, chỉ ẩn mục *Bảng xếp hạng*.

1. Tạo tài khoản và project tại https://supabase.com (gói Free).
2. Vào **SQL Editor → New query**, dán toàn bộ `supabase/schema.sql`, bấm **Run**.
3. Vào **Project Settings → API**, chép **Project URL** và khoá **anon public**.
4. GitHub repo → **Settings → Secrets and variables → Actions → tab Variables** → tạo `SUPABASE_URL` và `SUPABASE_ANON_KEY`. Lần đẩy code tiếp theo, workflow deploy sẽ build kèm 2 biến này.
   (Chạy trên máy: chép `.env.example` thành `.env.local` rồi điền.)

Bảng có 2 phạm vi: **Bài/Phim hôm nay** (theo ngày giờ Việt Nam và đúng tổ hợp kho, vì mỗi tổ hợp có bài hôm nay riêng) và **7 ngày qua** cho ván chơi một mình 5/8/10 lượt. Ván theo chủ đề, chơi nhóm và thách đấu không gửi điểm. Máy chủ kiểm tra điểm phải khớp kết quả từng lượt và chỉ nhận điểm của ngày hôm nay, nhưng vì là web tĩnh nên người rành kỹ thuật vẫn có thể gửi điểm giả — muốn chặt hơn cần thêm đăng nhập. Xoá tên/điểm không phù hợp trong **Table Editor → scores**.

## Kiểm tra video hằng tuần (GitHub Actions)

Workflow `.github/workflows/check-videos.yml` chạy 8:07 sáng thứ Hai (giờ VN) và có thể bấm chạy tay ở tab **Actions → Kiểm tra video hằng tuần → Run workflow**. Script `scripts/check_videos.mjs` kiểm tra toàn bộ ~1.050 video:

- luôn có: video còn tồn tại và còn cho phép nhúng (YouTube oEmbed, không cần khoá);
- nếu thêm secret `YT_API_KEY` (YouTube Data API v3, miễn phí trên Google Cloud Console): lượt xem dưới ngưỡng, video riêng tư, bị chặn xem tại Việt Nam;
- nếu thêm variable `SUPABASE_URL` + secret `SUPABASE_SERVICE_KEY` (khoá *service_role*, chỉ dùng ở đây, không đưa vào web): kèm danh sách báo lỗi người chơi đang mở.

Có vấn đề → tự mở (hoặc bình luận vào) issue **"Báo cáo video hằng tuần"** gắn nhãn `video-check`; kết quả cũng hiện ở trang tóm tắt của lần chạy. Lưu ý: GitHub tạm dừng lịch chạy của repo không có hoạt động trong 60 ngày, khi đó vào tab Actions bật lại.

## Cách chọn bài (xác suất)

1. Số bài trong ván được **chia đều theo các khu vực đã chọn**.
2. Trong mỗi khu vực, bài được rút **ngẫu nhiên có trọng số**: trọng số = 1 / √(số bài của ca sĩ đó). Ca sĩ có 16 bài (Sơn Tùng) chỉ "nặng" gấp 4 lần ca sĩ có 1 bài, thay vì gấp 16 lần như rút đều. Chỉnh hằng số `ARTIST_POWER` trong `src/lib/game.js` (0 = mọi bài ngang nhau, 1 = mọi ca sĩ ngang nhau).
3. Một ván **không có 2 bài cùng ca sĩ chính**, và tránh 120 bài vừa nghe gần nhất.

## Đưa game lên mạng (chơi online)

Game là trang web tĩnh (HTML/JS/CSS), nhạc phát trực tiếp từ YouTube/iTunes trên trình duyệt người chơi, nên **không cần máy chủ backend hay cơ sở dữ liệu**. Bản build dùng đường dẫn tương đối (`base: './'` trong `vite.config.js`) nên đặt ở tên miền gốc hay thư mục con đều chạy. Nên dùng HTTPS (các dịch vụ dưới đây đều có sẵn) để YouTube nhúng và nút Chia sẻ (clipboard) hoạt động.

### Cách 1 – GitHub Pages (miễn phí, tự cập nhật mỗi lần push) – khuyên dùng

1. Tạo repo mới trên github.com, ví dụ `doan-nhac` (Public, không tạo README).
2. Mở PowerShell trong thư mục dự án:
   ```bash
   git init
   git add .
   git commit -m "Đoán Nhạc"
   git branch -M main
   git remote add origin https://github.com/<tên-tài-khoản>/doan-nhac.git
   git push -u origin main
   ```
3. Trên GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Mở tab **Actions**, chờ workflow "Deploy to GitHub Pages" chạy xong (1–2 phút). Game ở địa chỉ
   `https://<tên-tài-khoản>.github.io/doan-nhac/`.

Lần sau chỉ cần `git add . && git commit -m "..." && git push` là trang tự cập nhật (file `.github/workflows/deploy.yml`).

### Cách 2 – Vercel hoặc Netlify

Đăng nhập vercel.com / netlify.com bằng GitHub → *Add new project* → chọn repo `doan-nhac` → Deploy. Cấu hình đã có sẵn trong `vercel.json` / `netlify.toml` (build `npm run build`, thư mục `dist`).

### Cách 3 – VPS / máy chủ riêng (Docker + nginx)

```bash
docker build -t doan-nhac .
docker run -d -p 80:80 --restart unless-stopped --name doan-nhac doan-nhac
```
Hoặc không dùng Docker: chạy `npm run build` rồi chép thư mục `dist/` vào web root của nginx/Apache (cấu hình mẫu trong `nginx.conf`). Nhớ bật HTTPS (ví dụ Certbot/Let's Encrypt).

### Ghi chú khi chạy online
- Điểm, thống kê và lựa chọn của mỗi người được lưu trong trình duyệt của chính họ (`localStorage`), không có bảng xếp hạng chung.
- "Bài hôm nay" giống nhau với mọi người chọn cùng tổ hợp khu vực (tính theo ngày trên máy người chơi).
- Nút Chia sẻ tự kèm link trang để bạn bè bấm vào chơi.
