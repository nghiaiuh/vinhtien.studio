# Typography

**[Đ]** `getComputedStyle` trong phiên desktop tại `innerWidth=1309`, `innerHeight=818`: navigation font-family `Geist, "Helvetica Neue", Arial, sans-serif`, font-size `18px`; heading wordmark `67.2873px`, weight `500`, line-height `76px`, letter-spacing `-2.69149px`. Khi chi tiết Cortaderas mở, heading h2 đo được `273.6px`, weight `700`, cùng font stack. Đây là giá trị computed ở thời điểm đo, không phải design token đã chứng minh.

**[Đ]** Ở innerWidth 1745: h1 74px; 1164: 59.8109px; 931 và 698: 72px; 355: 42.5891px. Các giá trị có thể chịu ảnh hưởng viewport/zoom/transition: browser yêu cầu viewport 1920/1440/1280/1024/768/390 nhưng innerWidth thực tế lần lượt 1745/1309/1164/931/698/355. Không gọi đây là đo chính xác ở các breakpoint yêu cầu.

**[?]** Nguồn font, file font, line wrapping trong mọi trạng thái, animation chữ và CSS gốc chưa được xác minh. Wordmark đậm/nhạt là phân cấp quan sát được; không suy từ font stack rằng font thực sự đã tải thành công.

**Bổ sung:** CSSOM công khai có @font-face Geist 400/500/600/700 và Geist Mono 500/700 tải từ `/fonts/geist/` với `font-display:swap`; xem [evidence](evidence/layout-runtime-2026-11-28.md). Khai báo không chứng minh font tải thành công trong mọi phiên hoặc cấp quyền sao chép asset.
