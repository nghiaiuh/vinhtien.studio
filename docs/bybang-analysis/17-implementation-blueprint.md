# Blueprint sơ bộ — chưa phải đặc tả tái tạo chính xác

**Trạng thái:** không thể đưa cho agent để tái hiện chính xác mà không khảo sát thêm. Các chi tiết dưới đây là đề xuất cho một site nguyên bản, không phải thông số đo của Bybang.

## Kiến trúc đề xuất

```text
app/                routes và layout
features/exhibition/ trường ảnh + data model
features/index/      danh sách + preview
features/detail/     chi tiết, focus, deep-link
features/contact/    form có validation và consent
components/shell/    navigation, footer, menu mobile
motion/              state machine + reduced-motion
assets/              ảnh được cấp quyền, metadata nguồn
```

## State và điều kiện nghiệm thu

1. Index có selected item; keyboard focus và touch chọn được preview; click mở chi tiết. URL mô tả item và có nút đóng; quay lại khôi phục ngữ cảnh.
2. Detail có heading dễ đọc, metadata, mô tả, ảnh, action. Khi mở/đóng quản lý focus và không gây tràn ngang; animation hủy an toàn khi chuyển nhanh.
3. Menu mobile dùng `aria-expanded`, Escape, focus rõ; reduced motion giữ đầy đủ nội dung.
4. Trang có ảnh và nội dung của Vĩnh Tiến hoặc ảnh được cấp quyền, nhãn minh họa chính xác. Không tái dùng logo/ảnh Bybang.
5. Kiểm thử desktop/mobile, mạng chậm, ảnh lỗi, keyboard, reduced motion và build; đo LCP/CLS/INP trước khi đặt mục tiêu.

## Thiếu để thành bản đặc tả tái hiện

Toàn bộ route chi tiết và legal; ảnh chụp/video, kích thước chính xác từng section; timeline entry/exit/motion, hover/drag/touch; behavior cuộn các tốc độ; computed CSS đầy đủ; thư viện được xác minh; six viewport thực tế và reduced motion; performance trace. Xem [coverage](evidence/coverage.md).

**Cập nhật:** URL đầu trang của 13 mục và Legal đã xác minh tại [kiểm kê](evidence/page-inventory-update.md), nhưng không chứng minh mọi section/gallery đã kiểm tra. CSS title marquee, stagger index, ảnh About và Legal tại [animation-css](evidence/animation-css.md). Khi thiết kế cho Vĩnh Tiến, chọn timing, bố cục, typography, nội dung riêng và bổ sung đóng dialog bằng keyboard, quản lý focus. Đây là đề xuất, không phải xác nhận Bybang hỗ trợ đầy đủ. Blueprint vẫn thiếu screenshot/video, đo hành vi runtime và nhiều tương tác.

## Thông số tham khảo bổ sung

[Bằng chứng layout/runtime](evidence/layout-runtime-2026-11-28.md) ghi grid 16 cột desktop/8 cột tablet-mobile, breakpoint 980/640px, typography Geist khai báo, vị trí cluster index, tỷ lệ gallery và chuyển đổi cột trên mobile. Đã kiểm tra About: chọn tên cuộn tới ảnh; chọn ảnh mở hồ sơ; Escape bắt đầu đóng và snapshot sau không còn hồ sơ. Đã thấy canvas distortion và class `lenis`, chưa xác minh cấu hình hoặc đồ họa bên trong.

**Điểm chặn đối với từ “chính xác”:** chưa lưu được screenshot/video, chưa đo toàn bộ transition trong runtime, chưa kiểm tra tất cả gallery/interaction, chưa có hình và nội dung gốc được cấp phép sử dụng; còn thiếu phép đo performance và touch/reduced-motion thực. Vì vậy tài liệu đủ để dựng prototype tham khảo chi tiết hơn, chưa thể xác nhận clone khớp 1:1.
