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
  components/              Lobby, PreRound, Game, Reveal, Summary, ui, icons (SVG nét mảnh)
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
