# Kế hoạch nâng cấp Web Cây Thông Noel (`g:\noen`) — GitHub Pages, Login Maker (`huy`), Share Link, Ảnh & Giao diện Tiếng Việt

## 1. Hiện trạng đã kiểm tra
- **Cấu trúc tĩnh:** Dự án gồm `index.html`, `css/style.css`, và 8 tệp JS thuần (`config.js`, `environment.js`, `tree.js`, `butterflies.js`, `photos.js`, `letter.js`, `settings.js`, `main.js`) — tương thích 100% với **GitHub Pages** (không cần backend).
- **Vấn đề ảnh bị mờ khi bấm phóng to:**
  1. `js/settings.js` (`_compressImageFile`) ép nén ảnh tải lên xuống `maxSide = 480` và chất lượng `0.82`, khi mở lightbox `min(440px, 90vw)` trên màn hình Retina/HiDPI (2x–3x) bị phóng giãn gây mờ.
  2. `css/style.css` (`.polaroid-lightbox`) áp `transform: scale(1) rotate(-1deg)` và ép `.polaroid-lightbox-img-wrap` theo `aspect-ratio: 4 / 3` + `object-fit: cover`, làm ảnh bị cắt và nội suy mờ.
- **Kích thước ảnh lơ lửng:** `js/photos.js` đặt `baseW = 66 * depth`, `baseH = 78 * depth` và hover chỉ phóng `1.16x`, khá nhỏ trên màn hình lớn.
- **Chuỗi tiếng Anh còn sót:**
  - `index.html`: `Merry Christmas` (`#letter-title`), `With warmth & starlight ✨` (`.letter-sign`).
  - `js/config.js`: `defaultWish` và 6 `caption` trong `defaultPhotos` đang là tiếng Anh.
  - `js/settings.js`: `alt` mặc định `'Photo ' + ...`.

---

## 2. Kế hoạch triển khai chi tiết

### A. Chạy trên GitHub Pages + Phân quyền Login Maker (key: `huy`) + Link chia sẻ
1. **Cơ chế định tuyến URL tĩnh (không cần server):**
   - **Link đăng nhập Maker:** `?key=huy` (hoặc nhập key `huy` trong hộp thoại đăng nhập nhỏ khi bấm nút khóa/tạo cây). Khi xác thực đúng `huy`, lưu trạng thái Maker vào `sessionStorage` (`noel_maker_auth = '1'`) và hiển thị nút **Cài đặt / Tạo cây (`#settings-btn`)** cùng nút **Chia sẻ cây (`#share-btn`)**.
   - **Chế độ Khách xem (Viewer Mode):** Khi mở URL gốc hoặc link chia sẻ (`#tree=<encoded>`), ẩn quyền chỉnh sửa/cài đặt; người xem chỉ tương tác với cây thông, mở thiệp, bật nhạc, xem lại hiệu ứng và bấm phóng to ảnh.
2. **Đóng gói dữ liệu vào Link chia sẻ (`js/share.js` hoặc tích hợp `js/settings.js` + `js/config.js`):**
   - Gom trạng thái cây gồm: `wish` (lời chúc), `settings` (hiệu ứng tuyết/bướm/ảnh), và danh sách `photos` (URL + caption).
   - Nén chuỗi JSON bằng thuật toán nén gọn (LZ/Deflate-base64url thuần JS) gắn vào URL hash `#tree=...` để link chia sẻ hoạt động trực tiếp trên GitHub Pages mà không phụ thuộc `localStorage` của máy người nhận.
   - *Lưu ý kỹ thuật cho ảnh tải từ máy:* Ảnh dạng DataURL quá lớn sẽ làm URL quá dài; trong giao diện Maker sẽ nén riêng bản chia sẻ hoặc gợi ý dùng URL ảnh nếu vượt ngưỡng an toàn URL trình duyệt (~16–24 KB), kèm cảnh báo rõ bằng tiếng Việt khi tạo link.
3. **Chuẩn bị deploy GitHub Pages:**
   - Đảm bảo toàn bộ đường dẫn tài nguyên trong `index.html` là đường dẫn tương đối (`css/style.css`, `js/...`), thêm file `.nojekyll` nếu cần để GitHub Pages phục vụ file tĩnh trực tiếp.

### B. Tăng kích thước ảnh lơ lửng & Sửa triệt để lỗi mờ khi phóng to
1. **Ảnh khi lơ lửng to hơn (`js/photos.js`):**
   - Tăng kích thước gốc Polaroid từ `66 × 78` lên khoảng `86 × 102` (to hơn ~30%, vẫn cân đối không che khuất cây).
   - Tăng độ phóng khi rê chuột (`hover`) từ `1.16x` lên `1.24x` với viền sáng mượt hơn.
   - Bật `ctx.imageSmoothingEnabled = true` và `ctx.imageSmoothingQuality = 'high'` khi vẽ ảnh lên canvas.
2. **Fix lỗi ảnh bị mờ khi bấm phóng to (`js/settings.js`, `css/style.css`, `js/main.js`):**
   - Nâng giới hạn nén ảnh tải lên trong `js/settings.js` từ `maxSide = 480` lên `maxSide = 1280` (chất lượng JPEG `0.90`) để đủ độ nét trên màn hình HiDPI/Retina.
   - Sửa `.polaroid-lightbox` trong `css/style.css`:
     - Tăng khung hiển thị lên `width: min(580px, 92vw)` và bỏ ép `rotate(-1deg)` ở trạng thái mở (hoặc giữ góc `0deg` thẳng nét để tránh răng cưa/mờ nội suy subpixel).
     - Bỏ ép cứng `aspect-ratio: 4 / 3` + `object-fit: cover` gây cắt và kéo giãn; chuyển sang `max-height: 70vh`, `width: auto`, `max-width: 100%`, `object-fit: contain` để ảnh giữ đúng tỷ lệ gốc và nét căng.
     - Không phóng giãn ảnh nhỏ vượt quá kích thước thật nếu ảnh gốc có độ phân giải thấp.

### C. Kiểm tra & Việt hóa 100% giao diện (`index.html`, `css/style.css`, `js/config.js`, `js/settings.js`)
1. **Việt hóa toàn bộ văn bản còn sót:**
   - `index.html`: đổi `<title>`, `#letter-title` (`Giáng Sinh An Lành`), `.letter-sign` (`Gửi trọn yêu thương & ánh sao ✨`).
   - `js/config.js`: dịch `defaultWish` và toàn bộ 6 `caption` của `defaultPhotos` sang tiếng Việt tự nhiên.
   - `js/settings.js`: sửa `alt` mặc định sang tiếng Việt; thêm giao diện **Đăng nhập Maker (nhập key)**, nút **Sao chép link xem cây**, nút **Sao chép link Maker**, và thông báo trạng thái rõ ràng.
2. **Kiểm tra bố cục & trải nghiệm UI (`css/style.css`):**
   - Kiểm tra khoảng cách các nút góc trên phải (Nhạc, Xem lại, Chia sẻ/Đăng nhập, Cài đặt) trên cả desktop và mobile (`< 520px`) để không bị tràn hoặc đè nhau.
   - Kiểm tra nút đóng modal (`×`), thanh cuộn trong modal cài đặt và modal thiệp, và phản hồi chạm trên điện thoại khi bấm vào ảnh đang rơi.

---

## 3. Danh sách tệp dự kiến chỉnh sửa / bổ sung
1. `g:\noen\index.html` — Việt hóa tiêu đề/thiệp, thêm modal đăng nhập key `huy` và nút/modal chia sẻ link.
2. `g:\noen\css\style.css` — Fix CSS lightbox chống mờ ảnh, tinh chỉnh responsive thanh nút trên phải và giao diện modal đăng nhập/chia sẻ.
3. `g:\noen\js\config.js` — Việt hóa `defaultWish` và `defaultPhotos`, thêm cấu hình key & storage auth.
4. `g:\noen\js\photos.js` — Tăng kích thước ảnh lơ lửng + độ phóng khi hover + `imageSmoothingQuality = 'high'`.
5. `g:\noen\js\settings.js` — Nâng độ phân giải nén ảnh (`1280px`), tích hợp tạo/nạp link chia sẻ (`#tree=...`) và phân quyền Maker/Viewer.
6. `g:\noen\js\main.js` — Xử lý luồng đọc `?key=huy` / `#tree=...` khi khởi động, ẩn/hiện UI theo quyền, mở lightbox nét.
7. `g:\noen\.nojekyll` — Đảm bảo GitHub Pages phục vụ file tĩnh sạch sẽ.
