# Bằng chứng bổ sung: layout, interaction và runtime

Ngày 28/11/2026; https://bybang.co/; browser in-app. [CSS] = CSSOM khai báo; [DOM] = snapshot/computed trực tiếp; [QS] = thao tác quan sát. Không có ảnh/recording được lưu.

## Token, font và grid

- [CSS] `--site-bg:#fff`, `--site-ink:#141414`, muted alpha .3, faint alpha .2; grid edge/gap mặc định 32px/32px, <=980px là 20px/18px, <=640px là 16px/15px. Đây là token reference, không coi là token Vĩnh Tiến đã duyệt.
- [CSS] `@font-face`: Geist Regular 400, Medium 500, SemiBold 600, Bold 700; Geist Mono Medium 500 và Bold 700. File dưới `/fonts/geist/`, `font-display:swap`. Khai báo không cấp quyền sử dụng asset.
- [CSS] Mosaic desktop dùng 16 cột, `column=(100vw - 2*edge - 15*gap)/16`; tile dùng start, cols, top, aspect. <=980px dùng 8 cột; <=640px dùng biến mobile riêng. CSS reflow left/top/height/width 1.12s easing `cubic-bezier(.65,0,.35,1)`; media hover scale 1.04 trong .9s `cubic-bezier(.22,1,.36,1)`.
- [DOM] Ở viewport 1440×900, cột tính 56px; tile 3 cột 232px, 4 cột 320px. Mẫu đầu: Cortaderas `(start 8, cols 3, top -14, ratio 1.19565)`, Cortaderas `(13,4,-10,1.196875)`, Güemes Front `(4,4,22,1.196875)`, Güemes in `(11,2,18,1.34722)`. Top dùng row-unit nội bộ, không phải px. Snapshot có `scrollY=23580`, không đại diện trạng thái đầu.

## Responsive

- [CSS] <=980px đổi token grid; >=981px bật project index desktop; <=640px ẩn nav desktop, hiện menu toggle. Ở 390px index dùng thẻ ảnh dọc và caption thay cho index text + preview desktop. Detail chuyển metadata và mô tả thành cột <=980px; hàng ảnh chuyển cột <=640px.
- [DOM] Các lần đặt viewport báo innerWidth 1920,1440,1280,1024,980,768,640,390 đúng như yêu cầu; riêng yêu cầu 981 và 641 báo 982 và 642. Tại 980 edge/gap 20/18; 640 edge/gap 16/15. Menu `display:flex` tại 640 và 390, `none` tại 768 và lớn hơn trong phiên này.
- [DOM/QS] 390×844, Cortaderas detail sau chuyển cảnh có heading computed 109.312px; metadata/mô tả xếp dọc. Accessibility tree trình bày ảnh gallery bằng figure, không phải button phóng ảnh ở trạng thái mobile. Chưa xác minh trên thiết bị cảm ứng thật.

## Hình học index desktop

[DOM] Projects ở 1440×900: cluster fixed rect `(x=274.01,y=294,w=891.99,h=312)`; preview `(274.01,294,232,312)`; list `(538.01,306,627.99,288)`; gap cluster 32px, list gap 8px. Row đầu cao 29px; title 24px/28.8px weight 700, metadata gap 16px. Header fixed top/left 32px, width 1376px. Snapshot phụ thuộc nội dung.

## Detail desktop

- [CSS] Case card desktop margin-top `clamp(92px,23.7vh,243px)`, margin ngang site edge; padding 31px 30px 128px. Intro max width `min(854px,100% - 64px)`; metadata 230px, gap 32px, mô tả 18px/1.2. Body max 846px, gap 32px, margin-top 136px. Share/Close sticky top 31px.
- [CSS] Ảnh toàn hàng tỉ lệ 846:448; row đôi có portrait 408:529 và landscape 438:297; ảnh đơn portrait 558:712 rộng 558px. Không suy thứ tự toàn bộ gallery từ CSS.
- [CSS] <=980px intro xếp cột, body cách 96px; <=640px card padding 31px 16px 70px, heading 28vw, body gap 18px/margin-top 72px; ảnh trong row xếp cột.

## Team overlay và runtime

- [QS] Tại About, chọn tên Espartaco cuộn trang tới chân dung, snapshot scrollY khoảng 1163px tại 1280×720. Bấm ảnh `Expand` mở complementary hồ sơ, headline lớn, ảnh và link xã hội; URL vẫn `/about`.
- [DOM/QS] Khi mở có class `lenis lenis-stopped team-member-overlay-open` trên html. Escape: snapshot đầu có `team-member-overlay-closing`; snapshot tiếp theo không còn aside thành viên, html còn `lenis`. Chưa kiểm tra focus return hoặc touch.
- [CSS] Team overlay làm mờ chrome/ảnh About blur 10px, transition filter/opacity .52s `cubic-bezier(.65,0,.35,1)`; headline marquee ramp 2.8s sau 2s, sau đó linear 48s từ 4.8s, offset -.28em. Chưa đo frame thực tế.
- [DOM] Home có canvas `.scroll-image-distortion`; html có class `lenis`; CSS có selector Lenis. Đây là dấu hiệu mạnh về tích hợp mang tên Lenis, chưa xác minh package/phiên bản hay cấu hình, cũng chưa chứng minh canvas dùng WebGL/shader. Có preload font và một số ảnh; chưa có network waterfall.
