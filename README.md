# 🌱 Habit Tracker

Ứng dụng giúp bạn **theo dõi thói quen hằng ngày**: tạo thói quen, mỗi ngày mở app và bấm **Done** nếu đã làm. App tự động tính **streak** (chuỗi ngày liên tiếp), hiển thị **lịch sử theo ngày** và **phần trăm hoàn thành** theo tuần / tháng.

Built thuần **HTML + CSS + JavaScript**, lưu dữ liệu bằng `localStorage` — không cần cài đặt, không cần backend, mở là chạy.

---

## ✨ Tính năng

- ➕ **Tạo thói quen** với tên, biểu tượng (emoji) và màu sắc riêng
  - Ví dụ: Uống 2 lít nước, Tập thể dục 20 phút, Đọc sách 10 phút, Không hút thuốc, Ngủ trước 11h, Học tiếng Anh...
- ✅ **Bấm Done** mỗi ngày để đánh dấu đã hoàn thành
- 🔥 **Streak** — "đã duy trì 7 ngày liên tiếp", kèm streak tốt nhất từng đạt
- 📅 **Lịch theo ngày** — xem lịch sử cả tháng, bấm vào bất kỳ ngày nào để sửa lại (kể cả ngày đã qua)
- 📊 **Phần trăm hoàn thành** theo tuần (7 ngày), tháng (30 ngày) và cả năm (365 ngày)
- 📈 **Tổng quan** — số thói quen đã xong hôm nay, trung bình tuần, streak dài nhất
- 💾 **Tự lưu** mọi thứ trong trình duyệt (localStorage)
- 📱 Giao diện tối, responsive trên điện thoại

---

## 🚀 Cách chạy

Không cần build, không cần dependency. Chọn 1 trong 2 cách:

**Cách 1 — Mở trực tiếp**
Mở file `index.html` bằng trình duyệt (double-click hoặc kéo vào tab trình duyệt).

**Cách 2 — Chạy qua local server** (khuyến nghị)

```bash
cd habit-tracker
python3 -m http.server 8000
# Mở http://localhost:8000
```

> Lần đầu mở, app có sẵn 2 thói quen mẫu để bạn dùng thử. Xóa đi và tạo thói quen của riêng bạn bất cứ lúc nào.

---

## 🧭 Cách dùng

1. Bấm **+ Thêm thói quen** → nhập tên, chọn emoji + màu → **Lưu**.
2. Mỗi ngày, bấm nút **Done** trên thói quen đã hoàn thành.
3. Bấm vào **tên thói quen** để mở chi tiết: lịch, số liệu, sửa hoặc xóa.
4. Trong lịch, bấm vào một ô ngày để đánh dấu/bỏ đánh dấu ngày đó.

---

## 🗂️ Cấu trúc

```
habit-tracker/
├── index.html   # Bố cục giao diện
├── styles.css   # Giao diện (dark theme, responsive)
├── app.js       # Toàn bộ logic: streak, %, lịch, lưu trữ
└── README.md
```

### Mô hình dữ liệu

```js
habit = {
  id: "h-...",
  name: "Uống 2 lít nước mỗi ngày",
  emoji: "💧",
  color: "#22d3ee",
  createdAt: "2026-06-08",
  history: { "2026-06-08": true, "2026-06-07": true } // ngày đã hoàn thành
}
```

- **Streak hiện tại**: đếm ngược từ hôm nay (hoặc hôm qua nếu hôm nay chưa xong) đến khi gặp ngày bị bỏ lỡ.
- **% hoàn thành**: số ngày `Done` / số ngày trong khoảng (7 / 30 / 365), tính theo giờ địa phương.

---

## 🔧 Tùy biến nhanh

- Thêm emoji / màu: sửa mảng `EMOJIS` và `COLORS` đầu file `app.js`.
- Đổi giao diện: chỉnh các biến CSS trong `:root` ở `styles.css`.

Dữ liệu nằm trong `localStorage` của trình duyệt — xóa cache trình duyệt sẽ xóa dữ liệu.
