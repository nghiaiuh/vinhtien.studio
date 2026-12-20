# Layout theo trạng thái

| Màn | Cấu trúc quan sát [Q] | Vai trò / điều chưa biết |
|---|---|---|
| Home | Wordmark trung tâm, ảnh nhiều cỡ rải lệch; logo/điều hướng ở trên; cookie, đồng hồ ở các góc | Mở đầu bằng trường hình; chưa đo tọa độ từng ảnh hoặc cơ chế lặp |
| About | Khối giới thiệu và danh sách nhân sự ở trái; wordmark và ảnh ở giữa; nhiều figure trong DOM | Từ bản sắc sang con người; chưa khảo sát hết nội dung |
| Projects / Objects | Một ảnh dọc phía trái danh sách nhiều dòng ở vùng giữa; dòng đang chọn đen và hiện metadata | Cho so sánh nhanh; chưa xác minh hover, keyboard và toàn bộ trạng thái |
| Chi tiết Cortaderas | Tên rất lớn tràn ngang, Share/Close; metadata bên trái, mô tả bên phải rồi ảnh lớn | Chuyển từ chỉ mục sang câu chuyện; chưa đo toàn bộ gallery |
| Contact / Careers | Form nằm chính giữa trong region; nội dung trước có thể vẫn hiện/disabled trong lúc chuyển | Giữ ngữ cảnh; chưa xác minh kết thúc animation |
| Mobile | Menu thu gọn; Home cắt và sắp lại hình theo khung dọc | Thiết kế lại nhịp xem; chưa thử thiết bị thật |

Không có số container, gap, z-index hoặc chiều cao chính xác cho từng section: chưa đo. Sơ đồ tương đối ở [wireframes](wireframes/layouts.md).

## Đo bổ sung: Cortaderas Norte

Tại viewport thực 1440×900, detail `aside` cao khoảng 6210px; hero ảnh 846×448px ở x=297, y≈651. Gallery dùng grid lệch cột: cột 407px với gap 32px, ảnh dọc lớn 558×712px; các số cụ thể theo ảnh ghi trong [evidence/page-inventory-update](evidence/page-inventory-update.md). Header logo/Share/Close vẫn ở cạnh trên khi cuộn. Đây là mẫu duy nhất đo hình học; không ngoại suy cho các trang khác.

**Bổ sung:** [layout runtime](evidence/layout-runtime-2026-11-28.md) có lưới 16/8 cột, breakpoint, rect index tại viewport 1440×900 và cấu trúc case card; các số chỉ áp dụng cho điều kiện đo và selector được nêu. Chưa đo mọi section của mọi tác phẩm.
