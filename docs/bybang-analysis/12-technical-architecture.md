# Kiến trúc kỹ thuật: mức độ tin cậy

## Verified

- **[Q]** DOM công khai cung cấp script `https://bybang.co/assets/index-BiMTniyg.js`, stylesheet `https://bybang.co/assets/index-BYA8C14I.css` và một Cloudflare Insights beacon. Tên hash có thể thay đổi.
- **[Q]** Điều hướng sử dụng button; quan sát URL thay đổi và nội dung cập nhật, màn chi tiết được biểu diễn bằng complementary trong accessibility tree.
- **[Đ]** Computed font stack của các phần tử được kiểm tra là Geist, Helvetica Neue, Arial, sans-serif.
- **[Q]** Có nhiều button nhãn dự án lặp lại trong accessibility tree của Home. Không đủ chứng minh vì sao chúng lặp.

## Inferred / Unknown

**[S]** Tên bundle `/assets/index-*.js` gợi ý pipeline build frontend; không chứng minh framework hay Vite. Có chuyển nội dung không rời hẳn trạng thái cũ nhưng chưa chứng minh router/library cụ thể.

**[?]** React/Next/Vue, GSAP/ScrollTrigger, Lenis, Three.js, rendering strategy, source map, preload/lazy load, event listeners, observers, RAF, code splitting, CSS architecture: chưa kiểm chứng. Truy cập stylesheet qua công cụ web thất bại; không đọc hoặc suy luận package từ tên hiệu ứng.

**Bổ sung:** CSSOM trong browser đọc được dù web fetch trực tiếp không thành công. CSS xác nhận `animation-timeline:view()` cho một số ảnh About trong `@supports` và quy tắc reduced-motion; xem [animation-css](evidence/animation-css.md). Không suy ra thư viện JavaScript hay WebGL từ tên CSS.

**Runtime bổ sung:** DOM có `html.lenis`, và `lenis-stopped` khi hồ sơ nhân sự mở; CSS có selector Lenis. Đây là tín hiệu mạnh về tích hợp mang tên Lenis, chưa xác minh package/phiên bản/cấu hình. Có canvas `.scroll-image-distortion`, nhưng chưa xác minh rendering context, shader hay library. [Bằng chứng](evidence/layout-runtime-2026-11-28.md).
