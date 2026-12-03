# Tạo src/data/films.json cho chế độ "Đoán phim" (OST phim Việt + Nhật + Hàn + Trung; dữ liệu Nhật ở films_jp.py, Hàn ở films_kr.py, Trung ở films_cn.py).
# Lượt xem / độ dài / startTime lấy từ trang watch YouTube ngày 28/11/2026 (heatmap "phát lại nhiều nhất").
import json, pathlib

# youtubeId: (views_millions, length_s, startTime_s)
V = {
 'TD7sBUigDIU': (31.59, 286, 116), 'GYxggtZberM': (32.96, 319, 197), '5rKLpmsjlWQ': (10.46, 292, 238),
 'mzqvF_rIOx8': (55.65, 250, 72), '-nJ0WHEetsQ': (66.09, 282, 30), 'bH5m3YHjyWY': (6.14, 250, 47),
 '9ue1DivJxes': (7.17, 192, 140), '0VC6euBtKkk': (99.66, 305, 60), '0J51aUryra4': (8.60, 299, 59),
 'KvvmpqokmUw': (13.89, 304, 248), 'HsgTIMDA6ps': (45.05, 182, 12), 'uU-1VyT4TRE': (9.53, 264, 186),
 'xuakxSnFUxc': (20.71, 315, 88), 'Mb4xUU0utEI': (129.35, 317, 215), 'xqY59FOcUy8': (21.99, 226, 10),
 '-nnWBhKZeg0': (162.26, 338, 215), '1P4DaXgzVnE': (91.50, 265, 81), 'wyu0YvIQmVY': (6.00, 213, 133),
 'bbiaLscsAxU': (7.11, 288, 218), 'pX6nutvtDnI': (71.27, 270, 10), 'cdkSV-mBg0s': (47.25, 305, 75),
 'FSuRlhFcKc0': (5.16, 205, 160), 'Ct-VyuZKREs': (7.58, 273, 141), 'pwCaaico9M8': (134.99, 295, 55),
 'mOzTJgqTQeg': (6.03, 317, 120), 'XbGWXaha5u4': (13.80, 288, 170), '9AF-Zs-opjI': (22.44, 269, 21),
 'ejzGz84KG4I': (14.70, 283, 79), 'CJYYsEFB2eU': (17.64, 168, 108), 'i_RFIXCbP_A': (6.80, 115, 85),
 'BwN3NiZt-PU': (653.37, 273, 26), 'R-vyN9OjT4Q': (22.87, 261, 49), 'a5JHpCdQ8xA': (10.14, 194, 67),
 'PdbsnGuduvo': (63.32, 315, 34), 'Y29OrOVJUKs': (164.40, 558, 72), 'DQDu60-C-ns': (24.32, 317, 18),
 'Tlg574e9fuU': (23.02, 138, 10), 'Q74zn7zvNww': (6.65, 253, 47), '0nSJf7dwTtM': (12.37, 145, 17),
 'rWznOAwxM1g': (6.25, 312, 93), 'c9rrThkwnEY': (23.44, 234, 184), 'gyWUazuJBak': (25.49, 257, 72),
 '0yE4wEi8CFM': (28.69, 329, 164), '_aghWPzkB7M': (67.90, 229, 29), '7WJI7JU5Fek': (8.16, 354, 255),
 'pjm2aXT3A2M': (56.20, 221, 145), 'Uat4y7MG22I': (7.83, 306, 217), 'UbhxtQybTFo': (7.65, 312, 187),
 '1lZB1IBaXxU': (6.63, 234, 15), 'E1a1jqtFylo': (6.36, 339, 166), 'hza2ahW4c9s': (11.11, 204, 17),
 'BbdvPhw5EGQ': (8.57, 302, 204), 'UvQ5RprvdZU': (5.01, 240, 50), 'J3IRYx3PzzM': (9.01, 294, 52),
 'TCDZyV96GWY': (6.65, 261, 15), 'MtDik4dz3IA': (5.36, 311, 86), 'qjaBJbWXwu8': (65.86, 295, 100),
 'WCAh9FBaYW0': (11.95, 272, 37),
 'oMGPJ4uE_W8': (13.79, 242, 67), 'h7wd4o42wxc': (3.33, 191, 127), 'gEDpsS7p6Co': (8.55, 233, 22),
 'F__YjVhT8o8': (5.28, 267, 18), 'm6i4uRiLEKU': (4.60, 233, 76), 'erSjxn4ch7M': (22.45, 348, 48),
 'r7HA_9rKIMI': (86.01, 255, 17), 'kMlcXrUET8I': (5.75, 291, 81), 'hoGwZSWBefc': (3.59, 208, 151),
 'Hl2fJrjspCU': (3.79, 300, 177), 'UTv0spMLnus': (3.24, 333, 126), 'fFr8-kvbTuI': (12.31, 252, 97),
 'wUJZYZlehfE': (3.85, 283, 175), 'qH-pG2wBdlA': (3.82, 378, 237), 'yrlFv0-hkWE': (4.36, 294, 152),
 'EGsdHqlmEws': (3.07, 276, 221), 'dilFiJVC9is': (9.47, 451, 62), 'Q04JP_sA174': (9.72, 233, 92),
 'LvVjjRtQqPM': (17.67, 224, 150), 'o0fAgY2WvbU': (8.28, 326, 32), 'ZyVmfg1ST2o': (4.48, 300, 159),
 'nqOs4kwF3qY': (9.95, 300, 165), 'bEerT4yEsn4': (7.05, 122, 78), 'K06tUOb35DU': (4.01, 140, 41),
 'PRQq54KKtFY': (4.16, 117, 74), 'MgvA7ANFK4k': (4.20, 249, 143), 'RPoew8AHBHw': (3.67, 211, 145),
 '5Z1_pZTH5OI': (4.51, 287, 31), 'ISJJcBGc2Fs': (3.57, 323, 219),
}

D, T, W, H = 'Điện ảnh', 'Truyền hình', 'Web drama', 'Hoạt hình'
# (title, altTitles, year, type, directors, [(youtubeId, track, artist, note?)], note?)
FILMS = [
 ('Mưa Đỏ', ['Red Rain'], 2025, D, ['Đặng Thái Huyền'], [('-nJ0WHEetsQ', 'Còn Gì Đẹp Hơn', 'Nguyễn Hùng')]),
 ('Mai', [], 2024, D, ['Trấn Thành'], [('mzqvF_rIOx8', 'Sau Lời Từ Khước', 'Phan Mạnh Quỳnh')]),
 ('Bố Già', ["Dad, I'm Sorry"], 2021, D, ['Trấn Thành', 'Vũ Ngọc Đãng'], [
   ('GYxggtZberM', 'Cha Già Rồi Đúng Không', 'Ali Hoàng Dương'), ('TD7sBUigDIU', 'Sao Cha Không', 'Phan Mạnh Quỳnh'),
   ('5rKLpmsjlWQ', 'Điều Cha Chưa Nói', 'Ali Hoàng Dương')]),
 ('Bộ Tứ Báo Thủ', ['The Four Rascals'], 2025, D, ['Trấn Thành'], [('bH5m3YHjyWY', 'Chúng Ta Còn Ở Đó Không?', 'Orange')]),
 ('Lật Mặt 7: Một Điều Ước', ['Lat Mat 7', 'Face Off 7', 'One Wish'], 2024, D, ['Lý Hải'], [
   ('0J51aUryra4', 'Vẽ Lại Bức Tranh', 'Bùi Anh Tuấn'), ('MgvA7ANFK4k', 'Dù Con Đã Khôn Lớn', 'Yuno BigBoi x Tổng Đài')]),
 ('Lật Mặt: Nhà Có Khách', ['Lật Mặt 4', 'Lat Mat 4', 'Face Off 4'], 2019, D, ['Lý Hải'], [('erSjxn4ch7M', 'Gánh Mẹ', 'Quách Beem (sáng tác)')]),
 ('Đất Rừng Phương Nam', ['Song of the South'], 2023, D, ['Nguyễn Quang Dũng'], [
   ('uU-1VyT4TRE', 'Bài Ca Đất Phương Nam', 'NSƯT Trọng Phúc & dàn diễn viên')]),
 ('Cua Lại Vợ Bầu', ['Cua Lai Vo Bau'], 2019, D, ['Nhất Trung'], [
   ('KvvmpqokmUw', 'Mình Chia Tay Đi', 'Erik'), ('RPoew8AHBHw', 'Màu Nước Mắt', 'Nguyễn Trần Trung Quân')]),
 ('Mắt Biếc', ['Dreamy Eyes'], 2019, D, ['Victor Vũ'], [
   ('0VC6euBtKkk', 'Có Chàng Trai Viết Lên Cây', 'Phan Mạnh Quỳnh'), ('HsgTIMDA6ps', 'Từ Đó', 'Phan Mạnh Quỳnh'),
   ('xuakxSnFUxc', 'Hà Lan', 'Phan Mạnh Quỳnh'), ('9ue1DivJxes', 'Tôi Chỉ Muốn Nói', 'Phan Mạnh Quỳnh')]),
 ('Người Bất Tử', ['The Immortal'], 2018, D, ['Victor Vũ'], [('_aghWPzkB7M', 'Ngày Chưa Giông Bão', 'Bùi Lan Hương')]),
 ('Người Vợ Cuối Cùng', ['The Last Wife'], 2023, D, ['Victor Vũ'], [('Tlg574e9fuU', 'Bèo Dạt Mây Trôi', 'Thùy Chi')]),
 ('Em Chưa 18', ['Jailbait'], 2017, D, ['Lê Thanh Sơn'], [
   ('-nnWBhKZeg0', 'Yêu Là "Tha Thu"', 'Only C'), ('cdkSV-mBg0s', 'Nơi Ta Chờ Em', 'Will ft. Kaity Nguyễn'),
   ('xqY59FOcUy8', 'Em Chưa 18', 'Will, Lou Hoàng, Kaity Nguyễn')]),
 ('Chờ Em Đến Ngày Mai', ['Yes, I Do'], 2016, D, ['Đỗ Đức Thịnh'], [
   ('1P4DaXgzVnE', 'Ánh Nắng Của Anh', 'Đức Phúc'),
   ('Mb4xUU0utEI', 'Lạc Nhau Có Phải Muôn Đời', 'Erik', 'Chưa xác nhận là OST chính thức')]),
 ('Siêu Sao Siêu Ngố', ['Super Star Super Silly'], 2018, D, ['Đỗ Đức Thịnh'], [
   ('R-vyN9OjT4Q', 'Vỡ', 'Đức Phúc'), ('i_RFIXCbP_A', 'Bé Heo Ơi', 'Trường Giang')]),
 ('Taxi, Em Tên Gì?', ['Taxi Em Ten Gi', "Taxi, What's Your Name?"], 2016, D, ['Đỗ Đức Thịnh', 'Đinh Tuấn Vũ'], [
   ('Hl2fJrjspCU', 'Tôi Là Ai Trong Em (Đồi Thông)', 'Erik')]),
 ('4 Năm 2 Chàng 1 Tình Yêu', ['Bốn Năm Hai Chàng Một Tình Yêu', '4 Years 2 Guys 1 Love'], 2016, D, ['Luk Vân'], [
   ('pX6nutvtDnI', 'Hẹn Một Mai', 'Bùi Anh Tuấn')]),
 ('Tháng Năm Rực Rỡ', ['Go-Go Sisters'], 2018, D, ['Nguyễn Quang Dũng'], [
   ('bbiaLscsAxU', 'Nụ Hôn Đánh Rơi', 'Hoàng Yến Chibi'), ('wyu0YvIQmVY', 'Rực Rỡ Tháng Năm', 'Mỹ Tâm')]),
 ('Cô Ba Sài Gòn', ['The Tailor'], 2017, D, ['Trần Bửu Lộc', 'Kay Nguyễn'], [
   ('XbGWXaha5u4', 'Tân Thời', 'Jun Phạm'), ('mOzTJgqTQeg', 'Cô Ba Sài Gòn', 'Đông Nhi')]),
 ('Nhà Gia Tiên', ['Nha Gia Tien'], 2025, D, ['Huỳnh Lập'], [('Ct-VyuZKREs', 'Nhà Còn Thương Em Mà', 'Phương Mỹ Chi')]),
 ('Nghỉ Hè Sợ Nghỉ Hưu', ['Zero Meets Hero'], 2026, D, ['Huỳnh Lập'], [('F__YjVhT8o8', 'Rực Rỡ', 'Cody Nam Võ x Hứa Kim Tuyền, Dlight')]),
 ('Trạng Tí', ['Trạng Tí Phiêu Lưu Ký', 'Trang Ti'], 2021, D, ['Phan Gia Nhật Linh'], [('9AF-Zs-opjI', 'Trạng Tí', '365DABAND')]),
 ('Cô Gái Đến Từ Hôm Qua', ['The Girl from Yesterday'], 2017, D, ['Phan Gia Nhật Linh'], [
   ('0yE4wEi8CFM', 'Ngồi Hát Đỡ Buồn', 'Trúc Nhân'), ('gyWUazuJBak', 'Người Ta Nói', 'Trúc Nhân'),
   ('rWznOAwxM1g', 'Cô Gái Ngày Hôm Qua', 'Vũ Cát Tường')]),
 ('Em Là Bà Nội Của Anh', ['Sweet 20'], 2015, D, ['Phan Gia Nhật Linh'], [
   ('qH-pG2wBdlA', 'Mình Yêu Từ Bao Giờ', 'Miu Lê'), ('UTv0spMLnus', 'Em Là Bà Nội Của Anh', 'Trọng Hiếu')]),
 ('Ròm', ['Rom'], 2020, D, ['Trần Thanh Huy'], [('FSuRlhFcKc0', 'Chạy', 'Wowy')]),
 ('Ông Ngoại Tuổi 30', ['Scandal Makers'], 2018, D, ['Bảo Nhân', 'Namcito'], [
   ('pwCaaico9M8', 'Tâm Sự Tuổi 30', 'Trịnh Thăng Bình'), ('CJYYsEFB2eU', 'Vì Yêu Là Nhớ', 'Han Sara'),
   ('ejzGz84KG4I', 'Đời Dạy Tôi', 'Only C')]),
 ('Gái Già Lắm Chiêu 3', ['Gái Già Lắm Chiêu', 'Camellia Sisters'], 2020, D, ['Bảo Nhân', 'Namcito'], [
   ('EGsdHqlmEws', 'Em Không Thuộc Về Nơi Đây', 'Khánh Linh')]),
 ('Tấm Cám: Chuyện Chưa Kể', ['Tấm Cám', 'Tam Cam: The Untold Story'], 2016, D, ['Ngô Thanh Vân'], [
   ('BwN3NiZt-PU', 'Bống Bống Bang Bang', '365DABAND')]),
 ('Chị Mười Ba: 3 Ngày Sinh Tử', ['Chị Mười Ba', 'Sister Thirteen'], 2020, D, ['Khương Ngọc'], [
   ('a5JHpCdQ8xA', 'Chị Mười Ba', 'Huỳnh James ft. Pjnboys')]),
 ('Cục Vàng Của Ngoại', ['Cuc Vang Cua Ngoai'], 2025, D, ['Khương Ngọc'], [('Q74zn7zvNww', 'Kiếm Đâu Bây Giờ', 'Nguyễn Hùng')]),
 ('Thưa Mẹ Con Đi', ['Goodbye Mother'], 2019, D, ['Trịnh Đình Lê Minh'], [('DQDu60-C-ns', 'Cảm Ơn Và Xin Lỗi', 'Chillies')]),
 ('Chàng Trai Năm Ấy', ['Chang Trai Nam Ay'], 2014, D, ['Quang Huy'], [('PdbsnGuduvo', 'Chắc Ai Đó Sẽ Về', 'Sơn Tùng M-TP')]),
 ('Em Gái Mưa', ['Once Upon a Rain'], 2018, D, ['Kawaii Tuấn Anh'], [('Y29OrOVJUKs', 'Em Gái Mưa', 'Hương Tràm')]),
 ('Chị Chị Em Em', ['Sister Sister'], 2019, D, ['Kathy Uyên'], [('c9rrThkwnEY', 'Shh! Chỉ Ta Biết Thôi', 'Chi Pu')]),
 ('Chị Chị Em Em 3', ['Sister Sister 3'], 2026, D, ['Nguyễn Hữu Hoàng'], [('kMlcXrUET8I', 'Thế Nào Là Đúng?', 'Bảo Anh')]),
 ('Nụ Hôn Bạc Tỷ', ['Nu Hon Bac Ty'], 2025, D, ['Thu Trang'], [
   ('0nSJf7dwTtM', 'Tiến Hay Lùi', 'SOOBIN x Bùi Công Nam'), ('5Z1_pZTH5OI', 'Nỗi Buồn Em Đánh Rơi', 'Trà My Idol')]),
 ('Mẹ Chồng', ['Mother-in-law'], 2017, D, ['Lý Minh Thắng'], [('7WJI7JU5Fek', 'Cánh Hoa Tàn', 'Hương Tràm')]),
 ('Chìa Khóa Trăm Tỷ', ['A Hundred Billion Key'], 2022, D, ['Võ Thanh Hòa'], [
   ('Uat4y7MG22I', 'Tìm Được Nhau Khó Thế Nào', 'Anh Tú x Bùi Công Nam')]),
 ('Hẹn Em Ngày Nhật Thực', ['Meet Me at the Eclipse'], 2026, D, ['Lê Thiện Viễn'], [
   ('UbhxtQybTFo', 'Xuân Thì', 'Phan Mạnh Quỳnh'), ('ISJJcBGc2Fs', 'Hẹn Ước Xin Khuất Lời', 'Quốc Thiên')]),
 ('Cảm Ơn Người Đã Thức Cùng Tôi', ['Cam On Nguoi Da Thuc Cung Toi'], 2026, D, ['Chung Chí Công'], [
   ('J3IRYx3PzzM', 'Cảm Ơn Người Đã Thức Cùng Tôi', 'Phùng Khánh Linh'), ('MtDik4dz3IA', 'Ở Trong Khu Rừng', 'Nguyễn Hùng'),
   ('K06tUOb35DU', 'A Little Dream Of Me', 'Thảo Tâm ft. Công Dương')]),
 ('Chị Trợ Lý Của Anh', ['Chi Tro Ly Cua Anh'], 2019, D, ['Mỹ Tâm'], [
   ('r7HA_9rKIMI', 'Nơi Mình Dừng Chân', 'Mỹ Tâm'), ('h7wd4o42wxc', 'Sao Cũng Được', 'Mai Tài Phến')]),
 ('Bò Sữa Bay', ['Bo Sua Bay'], 2026, D, ['Nguyễn Phạm Thành Đạt'], [
   ('oMGPJ4uE_W8', 'Gói Con Tim Làm Quà', 'Mounter x Nguyễn Hùng'), ('gEDpsS7p6Co', 'Lỡ Thương Nhau', 'Mounter x Nguyễn Hùng')]),
 ('Địa Đạo: Mặt Trời Trong Bóng Tối', ['Địa Đạo', 'Tunnels: Sun in the Dark'], 2025, D, ['Bùi Thạc Chuyên'], [
   ('m6i4uRiLEKU', 'Mặt Trời Trong Bóng Tối', 'NSƯT Cao Minh, Lamoon, Saigon Choir')]),
 # Truyền hình
 ('Gạo Nếp Gạo Tẻ', ['Gao Nep Gao Te'], 2018, T, ['Nguyễn Hoàng Anh', 'Võ Thạch Thảo'], [('hza2ahW4c9s', 'Yêu Rồi', 'Tino')]),
 ('Đi Giữa Trời Rực Rỡ', ['Di Giua Troi Ruc Ro'], 2024, T, ['Đỗ Thanh Sơn'], [('pjm2aXT3A2M', 'Đi Giữa Trời Rực Rỡ', 'Ngô Lan Hương')]),
 ('Hướng Dương Ngược Nắng', ['Huong Duong Nguoc Nang'], 2020, T, ['Vũ Trường Khoa'], [('E1a1jqtFylo', 'Yêu Là Thế Ư?', 'Hương Ly')]),
 ('Thương Ngày Nắng Về', ['Thuong Ngay Nang Ve'], 2021, T, ['Vũ Trường Khoa', 'Bùi Tiến Huy'], [('1lZB1IBaXxU', 'Ước Mơ Của Mẹ', 'Văn Mai Hương')]),
 ('Tiếng Sét Trong Mưa', ['Tieng Set Trong Mua'], 2018, T, ['Nguyễn Phương Điền'], [
   ('UvQ5RprvdZU', 'Tiếng Sét Trong Mưa', 'Trúc Chi', 'Sát ngưỡng lượt xem')]),
 ('Mối Tình Đầu Của Tôi', ['She Was Pretty (bản Việt)'], 2019, T, ['Bảo Nhân', 'Namcito'], [
   ('qjaBJbWXwu8', 'Chờ Ngày Anh Nhận Ra Em', 'Thùy Chi'), ('TCDZyV96GWY', 'Chẳng Để Em Xa Anh', 'Đức Phúc')]),
 ('Lặng Yên Dưới Vực Sâu', ['Lang Yen Duoi Vuc Sau'], 2017, T, ['Đào Duy Phúc'], [('yrlFv0-hkWE', 'Lặng Yên', 'Bùi Anh Tuấn ft. Ái Phương')]),
 ('Hương Vị Tình Thân', ['Huong Vi Tinh Than'], 2021, T, ['Nguyễn Danh Dũng'], [('wUJZYZlehfE', 'Hương Tình Thân', 'Lâm Bảo Ngọc')]),
 ('Gia Đình Là Số 1', ['Gia Đình Là Số Một', 'Home Sweet Home'], 2017, T, [], [
   ('hoGwZSWBefc', 'Anh Yêu Đơn Phương Em Đấy', 'Đinh Vương Linh')], 'Chưa rõ đạo diễn'),
 # Web drama
 ('Ai Chết Giơ Tay', ['Ai Chet Gio Tay'], 2018, W, ['Huỳnh Lập'], [
   ('WCAh9FBaYW0', 'Vậy Coi Được Không?', 'Bùi Công Nam'), ('BbdvPhw5EGQ', 'Mình Yêu Nhau Từ Kiếp Nào?', 'Dương Hoàng Yến')]),
 ('Chàng Trai Của Em', ['Chang Trai Cua Em'], 2016, W, ['Ê-kíp FAPtv'], [('fFr8-kvbTuI', 'Nhìn Vào Đôi Mắt Này', 'Long Cao ft. Thái Vũ')]),
 ('Là Anh', ['La Anh'], 2016, W, ['Ê-kíp FAPtv'], [('Q04JP_sA174', 'Những Bức Tranh Màu', 'Long Cao ft. Thái Vũ')]),
 ('Em Là Của Anh Đừng Của Ai', ['Em Cua Anh Dung Cua Ai'], 2017, W, ['Ê-kíp FAPtv'], [('dilFiJVC9is', 'Em Của Anh Đừng Của Ai', 'Long Cao')]),
 ('Yêu Ư? Để Sau', ['Yeu U De Sau'], 2017, W, ['Ê-kíp FAPtv'], [('nqOs4kwF3qY', 'Hẹn Ngày Mai Yêu', 'Long Cao')]),
 ('Ai Nói Tui Yêu Anh!', ['Ai Noi Tui Yeu Anh'], 2018, W, ['Ê-kíp FAPtv'], [('ZyVmfg1ST2o', 'Mảnh Ghép Cuối Cùng', 'Long Cao')]),
 ('Liên và Đạt', ['Liên & Đạt', 'Lien va Dat'], 2023, W, [], [('o0fAgY2WvbU', 'Tội Cho Em', 'Đỗ Khánh Vân x Cody Nam Võ')], 'Chưa rõ đạo diễn'),
 # Hoạt hình
 ('Thỏ Bảy Màu', ['Tho Bay Mau', 'Thỏ 7 Màu'], 2021, H, ['Huỳnh Thái Ngọc'], [
   ('LvVjjRtQqPM', 'Đâu Ai Dám Hứa', 'Czee'), ('bEerT4yEsn4', 'Lý Kéo Chài', 'Huybothai x Cao Bá Hưng'),
   ('PRQq54KKtFY', 'Em Là Bông Hồng Nhỏ', 'Huybothai x Lena')]),
]

def fmt(m):
    return f'{m:.1f}M views' if m < 100 else f'{m:.0f}M views'

out = []
def track(yid, name, artist, views, length, start, note=None):
    item = {'youtubeId': yid, 'title': name, 'artist': artist, 'viewCount': round(views * 1e6),
            'verifiedViews': fmt(views), 'startTime': start, 'duration': length,
            'coverUrl': f'https://i.ytimg.com/vi/{yid}/hqdefault.jpg'}
    if note: item['note'] = note
    return item

for i, f in enumerate(FILMS, 1):
    title, alts, year, typ, dirs, tracks = f[:6]
    note = f[6] if len(f) > 6 else None
    tr = [track(t[0], t[1], t[2], *V[t[0]], t[3] if len(t) > 3 else None) for t in tracks]
    film = {'id': f'vnf-{i:03d}', 'title': title, 'altTitles': alts, 'year': year, 'type': typ,
            'directors': dirs, 'region': 'VN', 'group': 'VN', 'tracks': tr}
    if note: film['note'] = note
    out.append(film)

# ---- Nhật Bản: người đóng & anime (ngưỡng 20M, từ 2010) ----
from films_jp import VJ, NEW, ANIME, LIVE
root = pathlib.Path(__file__).resolve().parent.parent
SONGS = {x['youtubeId']: x for x in json.loads((root / 'src/data/songs.json').read_text(encoding='utf-8'))}

def jp_track(yid):
    if yid in NEW:
        name, artist = NEW[yid]
        return track(yid, name, artist, *VJ[yid])
    s = SONGS[yid]
    return track(yid, s['title'], s['artist'], s['viewCount'] / 1e6, s['duration'], s['startTime'])

for prefix, group, items in (('jpl', 'JP-LIVE', LIVE), ('jpa', 'JP-ANIME', ANIME)):
    for i, (title, alts, orig, year, typ, dirs, ids) in enumerate(items, 1):
        out.append({'id': f'{prefix}-{i:03d}', 'title': title, 'altTitles': alts, 'originalTitle': orig,
                    'year': year, 'type': typ, 'directors': dirs, 'region': 'JP', 'group': group,
                    'tracks': [jp_track(y) for y in ids]})

# ---- Hàn Quốc (ngưỡng 20M, từ 2010) ----
from films_kr import VK, KOREA
for i, (title, alts, orig, year, typ, dirs, ids) in enumerate(KOREA, 1):
    out.append({'id': f'krf-{i:03d}', 'title': title, 'altTitles': alts, 'originalTitle': orig,
                'year': year, 'type': typ, 'directors': dirs, 'region': 'KR', 'group': 'KR',
                'tracks': [track(y, VK[y][3], VK[y][4], *VK[y][:3]) for y in ids]})

# ---- Trung Quốc (gồm Đài Loan; ngưỡng 20M, từ 2010) ----
from films_cn import VC, CHINA
for i, (title, alts, orig, year, typ, dirs, ids) in enumerate(CHINA, 1):
    out.append({'id': f'cnf-{i:03d}', 'title': title, 'altTitles': alts, 'originalTitle': orig,
                'year': year, 'type': typ, 'directors': dirs, 'region': 'CN', 'group': 'CN',
                'tracks': [track(y, VC[y][3], VC[y][4], *VC[y][:3]) for y in ids]})

ids = [t['youtubeId'] for f in out for t in f['tracks']]
dup = {i for i in ids if ids.count(i) > 1}
assert not dup, f'trùng video {dup}'
MIN = {'VN': 3.0, 'JP-LIVE': 20.0, 'JP-ANIME': 20.0, 'KR': 20.0, 'CN': 20.0}
FROM = {'VN': 2010, 'JP-LIVE': 2010, 'JP-ANIME': 2010, 'KR': 2010, 'CN': 2010}
for f in out:
    assert f['year'] >= FROM[f['group']], f['title']
    for t in f['tracks']:
        assert t['viewCount'] >= MIN[f['group']] * 1e6, (f['title'], t['title'], t['verifiedViews'])
p = root / 'src/data/films.json'
p.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
from collections import Counter
print(len(out), 'phim,', len(ids), 'bài OST')
print(Counter(f['group'] for f in out))
print(Counter((f['group'], f['type']) for f in out))
print(Counter(f['group'] for f in out for t in f['tracks']))
