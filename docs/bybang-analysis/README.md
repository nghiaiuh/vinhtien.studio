# Bybang — hồ sơ nghiên cứu frontend

**Trạng thái: nghiên cứu một phần, chưa đủ để tái hiện chính xác.** Khảo sát https://bybang.co/ ngày 28/11/2026 trong trình duyệt in-app. Đã xem Home, About, Projects, Objects, Contact, Careers, một chi tiết dự án, và menu ở viewport hẹp. Không sửa source dự án.

## Tóm tắt

Bybang dùng nền sáng, typography sans đậm và nhiều khoảng trống. Home là trường ảnh phân tán quanh wordmark; Projects và Objects là danh sách chọn kèm ảnh; chi tiết mở thành lớp nội dung với tên rất lớn. Contact và Careers xuất hiện như các lớp form trong cùng không gian. Mobile thay dãy điều hướng bằng menu.

**Giới hạn quan trọng:** chưa khảo sát toàn bộ trang chi tiết, toàn bộ interaction, full scroll timeline, keyboard, touch thật, reduced-motion, network waterfall hay các chỉ số hiệu năng. Chưa lưu được ảnh chụp hoặc recording vào thư mục. Chỉ số, thời gian, easing chưa đo được không được suy ra là fact. Tài liệu này chưa đáp ứng yêu cầu một blueprint đầy đủ không cần khảo sát lại.

**Bổ sung 28/11:** đã mở màn đầu của 13 mục trong hai danh mục và Legal; đã trích xuất timing/keyframe từ CSS công khai. Xem [kiểm kê trang](evidence/page-inventory-update.md) và [bằng chứng animation](evidence/animation-css.md). Chưa kiểm tra toàn bộ gallery, chưa đo timeline theo video, screenshot vẫn chưa lưu được vì giới hạn công cụ ghi trong kiểm kê.

Đã đo thêm hình học gallery của Cortaderas tại 1440×900 và quan sát một lần trang trở về Home sau cuộn đến cuối; chưa biết đây là thiết kế hay lỗi. Đây vẫn chưa phải bộ đặc tả đủ để cam kết clone chính xác pixel/motion.

## Mục lục

1. [Tổng quan](01-website-overview.md) · [Sitemap](02-sitemap.md) · [Ngôn ngữ thiết kế](03-design-language.md)
2. [Layout](04-layout-analysis.md) · [Typography](05-typography-system.md) · [Animation](06-animation-system.md) · [Cuộn](07-scroll-experience.md)
3. [Interaction](08-component-interactions.md) · [Hiệu ứng](09-visual-effects.md) · [Chuyển trang](10-page-transitions.md) · [Storytelling](11-storytelling.md)
4. [Kỹ thuật](12-technical-architecture.md) · [Responsive](13-responsive-design.md) · [Hiệu năng](14-performance.md)
5. [Chiến lược tái dựng](15-reconstruction-strategy.md) · [Patterns](16-design-pattern-library.md) · [Blueprint sơ bộ](17-implementation-blueprint.md)
6. [Nhật ký bằng chứng](evidence/observation-log.md) · [Wireframe](wireframes/layouts.md) · [Thiếu bằng chứng](evidence/coverage.md)

Ký hiệu **[Q]** quan sát trực tiếp; **[Đ]** đo trực tiếp trong phiên; **[S]** suy luận; **[ĐX]** đề xuất; **[?]** chưa xác minh. Tên và hình của nguồn là tài sản bên thứ ba, không dùng lại cho sản phẩm khi chưa có quyền.

**Khảo sát bổ sung:** [layout và runtime](evidence/layout-runtime-2026-11-28.md) có lưới, breakpoint, typography, hình học index desktop và team overlay. Đây vẫn chưa phải kiểm tra toàn bộ trạng thái hoặc bằng chứng video/screenshot lưu trên đĩa.
