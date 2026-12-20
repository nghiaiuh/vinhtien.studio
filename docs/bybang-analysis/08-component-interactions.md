# Interaction và trạng thái

| Component | Đã quan sát [Q] | Chưa xác minh |
|---|---|---|
| Navigation desktop | Các button Home/about/projects/objects/contact/careers; chọn mục đổi nội dung, mục active được nhấn mạnh | hover, focus toàn bộ mục, back/forward |
| Menu mobile | `menu` collapsed → click → `close` expanded và danh sách hiện; có nút Close menu | keyboard Escape, focus trap, touch thực |
| Danh sách dự án | Nút theo từng mục; chọn Cortaderas → danh sách disabled tạm, complementary chi tiết; URL `/projects/cortaderas` | hover từng mục, biến đổi ảnh, close bằng phím |
| Contact | Name, Last Name, Email, Company, Reason, Send; Reason mở listbox sáu lựa chọn | validate, submit, lỗi/thành công; không gửi form |
| Careers | Name, Last Name, Email, Portfolio/CV link, Focus, Send | mở Focus, validate, submit |
| Cookies | nút cookie?, yes, no, legal | các lựa chọn chưa thực hiện, persistence |
| Language | ENG pressed, ESP hiện diện | thay đổi ngôn ngữ, URL/persistence |
| Chi tiết | Share, Close, ảnh dạng button/figure, nút Contact us today | share, gallery, các destination khác |

**Chuỗi đã kiểm chứng:** click nút danh sách → trạng thái disabled tạm → lớp chi tiết xuất hiện → URL thay đổi. Không gán animation/easing chưa đo. Mọi disabled/loading/hover/focus không liệt kê là chưa thử.

**Bổ sung:** Share ở Güemes Front đổi nhãn thành `copied link`; click một ảnh mở dialog; ESP ở Legal đổi nội dung và `html.lang` sang tiếng Tây Ban Nha. Chi tiết và giới hạn của thử Escape tại [page-inventory-update](evidence/page-inventory-update.md). Chưa gửi form.

**About:** chọn tên nhân sự cuộn đến ảnh; chọn ảnh mở hồ sơ trong cùng `/about`, với ảnh lớn, mô tả và link. Escape khởi động trạng thái đóng và ở snapshot tiếp theo hồ sơ biến mất; chưa kiểm tra focus trở về. [Bằng chứng](evidence/layout-runtime-2026-11-28.md).
