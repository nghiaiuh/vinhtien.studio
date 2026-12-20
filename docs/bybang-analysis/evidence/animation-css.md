# Bằng chứng CSS — 28/11/2026

Nguồn: stylesheet `https://bybang.co/assets/index-BYA8C14I.css` đọc qua CSSOM và computed style trong trình duyệt in-app. Đây là cấu hình CSS, không phải đo video hoặc thời gian thực; URL có thể thay đổi.

| Target / trigger | Cấu hình xác minh | Giới hạn |
|---|---|---|
| Tiêu đề chi tiết | `caseTitleMarqueeRamp` delay 2s, duration 2.8s, easing `cubic-bezier(.5,0,.5,.5)`, forwards; `caseTitleMarqueeLinear` delay 4.8s, 48s, linear, infinite. Track hai bản chữ; `--case-title-ramp-distance:-.46em`. Ramp dịch từ 0 đến offset; linear từ offset đến `calc(-50% + offset)`; CSS tắt animation khi đóng. | Computed tại Revolve, viewport thực 1280 × 720. |
| Index desktop: ảnh preview | `projectIndexDesktopImageIn` .92s, delay .15s, `cubic-bezier(.65,0,.35,1)`; blur 10px → 0, opacity 0 → 1, y 46px → 0, scale .985 → 1. | CSS rule, chưa đo thời gian thực. |
| Index desktop: row | `projectIndexDesktopRowIn` duration `.64s + index × 34ms`, delay `.26s + index × 58ms`; blur 9px → 0, opacity 0 → biến row, y 34px → 0; opacity mặc định .3, active 1. | CSS rule. |
| About: ảnh đầu | .82s `cubic-bezier(.16,1,.3,1)`; opacity 0 → 1, y 92px → 0. | CSS rule. |
| About: các ảnh sau | `animation-timeline:view()` và `animation-range:entry entry 46%` trong `@supports`; opacity 0 → 1, y 82px → 0. | CSS reduced-motion tắt animation; chưa giả lập kiểm tra. |
| Legal: vào | `legalResolveBlur`: blur 10px → 0, opacity 0 → 1; title .92s, body .94s và delay thêm .12s; easing `cubic-bezier(.65,0,.35,1)`. | Intro delay có biến. |
| Legal: ra | `legalExitBlur`: blur 0 → 12px, opacity 1 → 0; title .48s, body .52s, cùng easing. | Chưa đo mọi exit. |
| Home mobile: item | `mosaicMobileEntry`: mặc định 1.45s, `cubic-bezier(.19,1,.22,1)`, delay biến; top từ offset mặc định -120vh đến vị trí item, scale .992 → 1. | Chưa xác minh trigger và override. |

Computed transition tại thời điểm đo: nav button `opacity .24s`; ảnh chi tiết `opacity .26s cubic-bezier(.65,0,.35,1)`; `aside article` `box-shadow .46s cubic-bezier(.16,1,.3,1)`. Không đồng nhất những thuộc tính này với toàn bộ page transition.

CSS có `.scroll-image-distortion` fixed phủ viewport, `pointer-events:none`, quy tắc ẩn media gốc khi có `data-image-distortion-ready` và ẩn lớp distortion ở reduced motion. Các dấu hiệu này chưa chứng minh WebGL, shader, thư viện hay hiệu ứng thực tế. Chưa có video, FPS hoặc dữ liệu reverse.
