# Responsive

**[Q]** Ở khung hẹp yêu cầu 390px, menu desktop được thay bằng `menu`; bấm mở thành `close` và danh sách dọc. Home hiển thị ảnh phân tán trong khung dọc, wordmark giữa và controls ở góc dưới. Đây là giả lập viewport, không phải thiết bị thật.

**[Đ]** Yêu cầu viewport 1920/1440/1280/1024/768/390 nhưng trình duyệt báo innerWidth 1745/1309/1164/931/698/355. Ở các innerWidth 698–1745 trong phiên, các button nav desktop được hiển thị; ở 355 chúng ẩn và nút menu hiển thị. Không thể kết luận breakpoint chính xác. Các phép đo typo ở [05](05-typography-system.md).

**[?]** Chưa khảo sát mọi trang tại mỗi kích thước, thao tác cảm ứng thật, landscape, reduced-motion, pinned sections, video/canvas hay mức đơn giản hóa animation. Không chứng nhận accessibility hoặc độ tương thích mobile toàn bộ.

**Cập nhật:** CSSOM xác nhận breakpoint `max-width:980px`, `min-width:981px` và `max-width:640px`. Lần đo mới nhận innerWidth 1920,1440,1280,1024,768,390 đúng giá trị yêu cầu; menu hiển thị tại 640/390. Index ở 390 dùng ảnh/caption theo chiều dọc; detail chuyển metadata và gallery sang một cột. Xem [layout runtime](evidence/layout-runtime-2026-11-28.md).
