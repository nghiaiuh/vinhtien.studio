# Chiến lược dựng lại có kiểm soát

Đây là **đề xuất độc lập**, không phải kết luận về stack của Bybang. Không thực hiện triển khai trong giai đoạn này.

- React/Next hiện có trong dự án làm nền; CSS grid/absolute và browser scroll trước. Chỉ bổ sung GSAP nếu prototype thực sự cần timeline phối hợp, và đo chi phí; không suy ra Bybang dùng GSAP.
- Tách `Shell`, `Navigation`, `ExhibitionField`, `ProjectIndex`, `Preview`, `DetailLayer`, `ContactPanel`, `CookieControls`. Data và ảnh phải là nội dung được phép dùng.
- Motion primitives: `enter`, `exit`, `crossfade`, `clipReveal`, có cleanup, reduced motion và ngắt giữa chừng. Mỗi chuyển cảnh có trạng thái hiển thị, disabled, focus và completion callback rõ ràng.
- Mobile: menu có nhãn, close/Escape, trả focus; hình có layout riêng. Đặt targets đủ lớn; native scroll; preload có giới hạn.
- Performance: ảnh responsive, tránh nhân bản DOM vô hạn không có giới hạn, virtualize khi có dữ liệu đủ lớn, chỉ chạy animation khi hiển thị, đo trước/sau.

Đề xuất tái hiện tinh thần, không sao chép thương hiệu/hình hoặc coi ảnh minh họa là tác phẩm Vĩnh Tiến.
