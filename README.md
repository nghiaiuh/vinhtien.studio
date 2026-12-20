# vinhtien.studio — Điêu Khắc Vĩnh Tiến

Website trưng bày tác phẩm điêu khắc và cảnh quan sân vườn cho **Điêu Khắc Vĩnh Tiến** (*The Art of Nature — “From Matter to Life”*).

> **Lưu ý về hình ảnh:** Một số hình ảnh minh hoạ trong dự án chỉ dùng để thử nghiệm giao diện và bố cục, không đại diện cho sản phẩm hoặc công trình đã được xác minh của Vĩnh Tiến.

## Tính năng chính

- **Home Gallery:** Thư viện ảnh cuộn dọc vô tận (virtual loop) với hiệu ứng **WebGL 1** (độ cong khi cuộn và stochastic diffusion khi rê chuột).
- **Intro & Transition:** Hiệu ứng mở đầu wordmark `vinhtien.studio`, cùng chuyển cảnh **FLIP / cover-morph** mượt mà giữa Home và Objects.
- **Objects (`/objects`):** Trưng bày 4 danh mục (**Tượng thú**, **Phù điêu kiến trúc**, **Cảnh quan sân vườn**, **Đá trang trí**) với spring-scroll toàn màn hình và bảng thông tin tối giản.
- **Tương tác & Điều hướng:** Con trỏ từ tính đơn nhất (`.global-cursor`) có hiệu ứng hút và mở rộng nền nút menu, điều hướng mượt với **GSAP** và **Lenis**.

## Công nghệ sử dụng

- **Next.js 15** (App Router) & **React 19**
- **TypeScript**
- **Tailwind CSS v4**
- **GSAP**, **Lenis** & custom **WebGL 1 shaders**

## Cấu trúc thư mục

Tuân theo kiến trúc phân tầng `app/ → features/ → core/ → foundation/`:

- `src/app/` — Entry points của Next.js App Router và stylesheet toàn cục.
- `src/features/` — Các module tính năng độc lập (`home/`, `objects/`, `navigation/`, `detail/`, `routes/`).
- `src/core/` — WebGL shaders, con trỏ từ tính, bridge chuyển cảnh và tiện ích tương tác dùng chung.
- `src/foundation/` — Dữ liệu danh mục tĩnh và helper (`works-data.ts`).

## Chạy dự án

```bash
npm install
npm run dev       # Chạy server phát triển tại http://localhost:3000
npm run lint      # Kiểm tra TypeScript (unused code) & kiến trúc thư mục
npm run typecheck # Kiểm tra kiểu dữ liệu nghiêm ngặt
npm run build     # Build bản production
npm run start     # Chạy bản production
```

## Kiểm thử

```bash
npm run test:architecture
npm run test:home-layout
npm run test:assets
npm run test:textures
```

Các bài test trình duyệt (`test:interactions`, `test:gallery`, `test:webgl`) cần server đang chạy cùng `playwright-core` và Chromium (tuỳ chọn biến môi trường `PLAYWRIGHT_CORE_PATH`, `CHROME_PATH`, `TEST_URL`).
