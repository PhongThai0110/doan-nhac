# Dữ liệu phim Trung Quốc (gồm cả phim Đài Loan, giống khu vực "Trung Quốc" của chế độ bài hát)
# cho chế độ "Đoán phim" — được build_films.py import.
# Ngưỡng: video OST chính thức (kênh hãng/nghệ sĩ/đài/Topic) ≥ 20 triệu lượt xem, phim từ 2010.
# Lượt xem / độ dài / startTime kiểm tra trên YouTube ngày 28/11/2026, tất cả cho phép nhúng.

# youtubeId: (views_millions, length_s, startTime_s, tên bài, nghệ sĩ)
VC = {
 'M7GkL--nb5M': (26.04, 199, 77, 'Lương Lương (涼涼)', 'Dương Tông Vĩ & Trương Bích Thần'),
 'lcVNSPXM2Nc': (34.41, 253, 174, 'Vô Ky (无羁)', 'Tiêu Chiến & Vương Nhất Bác'),
 'dDV36GmFP20': (35.31, 326, 175, 'Bất Nhiễm (不染)', 'Mao Bất Dịch'),
 '7I1SPKwTXJ0': (43.53, 228, 152, 'Anh Thích Em Biết Bao, Em Sẽ Biết (我多喜欢你，你会知道)', 'Vương Tuấn Kỳ'),
 'cFlSVJ7ORxs': (27.40, 241, 30, 'Nhất Tiếu Khuynh Thành (一笑傾城)', 'Uông Tô Lang'),
 'yF5k5kDJNgk': (21.58, 206, 116, 'Yêu Em Từ Cái Nhìn Đầu Tiên (微微一笑很傾城)', 'Dương Dương'),
 'ivqVNORpylY': (45.15, 189, 47, 'Quyết Ái (訣愛)', 'Chiêm Văn Đình (Faye)'),
 'sT-wpjhYy-0': (40.42, 243, 60, 'Như Ngày Nắng Như Ngày Mưa (像晴天像雨天)', 'Uông Tô Lang'),
 'pd3eV-SG23E': (148.98, 357, 60, 'Sau Này Của Chúng Ta (後來的我們)', 'Mayday'),
 'mJwyo5fH3jY': (22.14, 266, 55, 'Người Bạn Đã Yêu Rất Lâu (愛了很久的朋友)', 'Điền Phức Chân (Hebe)'),
 '04cHqPMD4So': (34.88, 249, 156, 'Năm Tháng Vội Vã (匆匆那年)', 'Vương Phi'),
 '37uw4W2MwgU': (39.35, 312, 152, 'Sau Khi Rời Xa Em (離開你以後)', 'Châu Hưng Triết (Eric Chou)'),
 'xWzlwGVQ6_Q': (180.42, 372, 104, 'Những Năm Tháng Ấy (那些年)', 'Hồ Hạ'),
 '_sQSXwdtxlY': (203.78, 289, 81, 'May Mắn Bé Nhỏ (小幸運)', 'Điền Phức Chân (Hebe)'),
 'TK7XIgszMNE': (31.04, 223, 8, 'Thanh Xuân Của Chúng Ta (我們青春)', 'Lý Ngọc Tỷ (Dino Lee)'),
 '8MG--WuNW1Y': (211.95, 275, 147, 'Nếu Như Có Thể (如果可以)', 'Vi Lễ An (WeiBird)'),
 'BRcudpJzy1I': (114.89, 241, 148, 'Có Một Loại Bi Thương (有一種悲傷)', 'A-Lin'),
 '6O_Zx9St9ik': (85.92, 321, 76, 'Em Không Thuộc Về Anh (你不屬於我)', 'Châu Hưng Triết (Eric Chou)'),
 '4iRupuNet3Q': (113.95, 256, 61, 'Muốn Gặp Anh Muốn Gặp Anh Muốn Gặp Anh (想見你想見你想見你)', '831 (Bát Tam Yêu)'),
 '7jYDYon4sGQ': (38.69, 274, 7, 'Last Dance', 'Ngũ Bách & China Blue'),
 '07hpRRx4xMg': (37.46, 244, 43, 'Nước Mắt Nhớ Anh (眼淚記得你)', 'Tôn Thịnh Hy (Shi Shi)'),
 'm78lJuzftcc': (82.48, 343, 61, 'Cái Tên Khắc Sâu Trong Tim (刻在我心底的名字)', 'Lư Quảng Trọng (Crowd Lu)'),
 'FMl7GEaYwAE': (80.89, 243, 38, 'Đi Ngang Nhân Gian (路過人間)', 'Úc Khả Duy'),
 'ybfWYpYhTQQ': (93.31, 281, 66, 'Cá Nhỏ (魚仔)', 'Lư Quảng Trọng (Crowd Lu)'),
 'HQ_mU73VhEQ': (98.82, 231, 151, 'Mấy Phần Mấy (幾分之幾)', 'Lư Quảng Trọng (Crowd Lu)'),
 'NluFa3bwZig': (91.52, 257, 99, 'Chờ Một Người (等一個人)', 'Lâm Hâm Nghi'),
 'hjXrL7CuAvc': (149.10, 279, 66, 'Khuyết Khẩu (缺口)', 'Dữu Trừng Khánh (Harlem Yu)'),
 'kiSYRbMn67I': (26.88, 299, 71, 'Muốn Biết Em Đang Nghĩ Gì (想知道你在想什麼)', 'Châu Hưng Triết (Eric Chou)'),
}

D, T = 'Điện ảnh', 'Truyền hình'

# (tên chính, [tên khác], tên gốc, năm, thể loại, [đạo diễn], [youtubeId...])
CHINA = [
 ('Tam Sinh Tam Thế Thập Lý Đào Hoa', ['Eternal Love', 'Ten Miles of Peach Blossoms', 'San Sheng San Shi'], '三生三世十里桃花', 2017, T,
  ['Lâm Ngọc Phân', 'Dư Thúy Hoa', 'Nhậm Hải Đào'], ['M7GkL--nb5M']),
 ('Trần Tình Lệnh', ['The Untamed', 'Chen Qing Ling'], '陈情令', 2019, T, ['Trịnh Vĩ Văn', 'Trần Gia Lâm'], ['lcVNSPXM2Nc']),
 ('Hương Mật Tựa Khói Sương', ['Ashes of Love', 'Xiang Mi Chen Chen Jin Ru Shuang'], '香蜜沉沉烬如霜', 2018, T, ['Chu Duệ Bân'], ['dDV36GmFP20']),
 ('Gửi Thời Thanh Xuân Ngây Thơ Tươi Đẹp', ['A Love So Beautiful', 'Zhi Wo Men Dan Chun De Xiao Mei Hao'], '致我们单纯的小美好', 2017, T,
  ['Diêu Đình Đình'], ['7I1SPKwTXJ0']),
 ('Yêu Em Từ Cái Nhìn Đầu Tiên', ['Love O2O', 'Vi Vi Nhất Tiếu Khuynh Thành', 'Wei Wei Yi Xiao Hen Qing Cheng'], '微微一笑很倾城', 2016, T,
  ['Lâm Ngọc Phân'], ['cFlSVJ7ORxs', 'yF5k5kDJNgk']),
 ('Thương Lan Quyết', ['Love Between Fairy and Devil', 'Cang Lan Jue'], '苍兰诀', 2022, T, ['Y Tranh'], ['ivqVNORpylY']),
 ('Khó Dỗ Dành', ['The First Frost', 'Nan Hong'], '难哄', 2025, T, ['Cù Hữu Ninh', 'Giang Thụy Chi', 'Giả Hạo'], ['sT-wpjhYy-0']),
 ('Sau Này Của Chúng Ta', ['Us and Them', 'Here, After, Us', 'Hou Lai De Wo Men'], '后来的我们', 2018, D, ['Lưu Nhược Anh'],
  ['pd3eV-SG23E', 'mJwyo5fH3jY']),
 ('Năm Tháng Vội Vã', ['Fleet of Time', 'Cong Cong Na Nian'], '匆匆那年', 2014, D, ['Trương Nhất Bạch'], ['04cHqPMD4So']),
 ('Hôn Lễ Của Em', ['Your Wedding', 'My Love', 'Ni De Hun Li'], '你的婚礼', 2021, D, ['Hàn Thiên'], ['37uw4W2MwgU']),
 ('Cô Gái Năm Ấy Chúng Ta Cùng Theo Đuổi', ['You Are the Apple of My Eye', 'Na Xie Nian'], '那些年，我們一起追的女孩', 2011, D,
  ['Cửu Bả Đao (Giddens Ko)'], ['xWzlwGVQ6_Q']),
 ('Thời Thiếu Nữ Của Tôi', ['Our Times', 'Wo De Shao Nu Shi Dai'], '我的少女時代', 2015, D, ['Trần Ngọc San'], ['_sQSXwdtxlY', 'TK7XIgszMNE']),
 ('Nguyệt Lão', ['Till We Meet Again', 'Yue Lao'], '月老', 2021, D, ['Cửu Bả Đao (Giddens Ko)'], ['8MG--WuNW1Y']),
 ('Câu Chuyện Buồn Hơn Cả Nỗi Buồn', ['More Than Blue', 'Bi Bei Shang Geng Bei Shang De Gu Shi'], '比悲傷更悲傷的故事', 2018, D,
  ['Lâm Hiếu Khiêm'], ['BRcudpJzy1I', '6O_Zx9St9ik']),
 ('Muốn Gặp Anh', ['Someday or One Day', 'Xiang Jian Ni'], '想見你', 2019, T, ['Hoàng Thiên Nhân'], ['4iRupuNet3Q', '7jYDYon4sGQ', '07hpRRx4xMg']),
 ('Cái Tên Khắc Sâu Trong Tim', ['Your Name Engraved Herein', 'Ke Zai Ni Xin Di De Ming Zi'], '刻在你心底的名字', 2020, D,
  ['Liễu Quảng Huy'], ['m78lJuzftcc']),
 ('Khoảng Cách Giữa Chúng Ta Và Cái Ác', ['The World Between Us', 'Wo Men Yu E De Ju Li'], '我們與惡的距離', 2019, T,
  ['Lâm Quân Dương'], ['FMl7GEaYwAE']),
 ('Hoa Giáp Nam Hài Chuyển Đại Nhân', ['Hua Jia Nan Hai Zhuan Da Ren', 'Hoa Giáp'], '花甲男孩轉大人', 2017, T, ['Cù Hữu Ninh'], ['ybfWYpYhTQQ']),
 ('Hoa Giáp Đại Nhân Chuyển Nam Hài', ['Hua Jia Da Ren Zhuan Nan Hai', 'Hoa Giáp (phim điện ảnh)'], '花甲大人轉男孩', 2018, D,
  ['Cù Hữu Ninh'], ['HQ_mU73VhEQ']),
 ('Quán Cà Phê Chờ Một Người', ['Café. Waiting. Love', 'Deng Yi Ge Ren Ka Fei'], '等一個人咖啡', 2014, D, ['Giang Kim Lâm'],
  ['NluFa3bwZig', 'hjXrL7CuAvc']),
 ("My Best Friend's Breakfast", ['Tôi Đã Ăn Bữa Sáng Của Chàng Trai Ấy Suốt Một Năm'], '我吃了那男孩一整年的早餐', 2022, D,
  ['Đỗ Chính Triết (Ryan Tu)'], ['kiSYRbMn67I']),
]
