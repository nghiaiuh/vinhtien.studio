# Review Thiết kế Layout, Animation & Effect — Vĩnh Tiến (`vinhtien.studio`)

> Báo cáo được tổng hợp trực tiếp từ mã nguồn hiện tại trong `src/` và ảnh chụp render thực tế bằng Playwright (`1440×900` desktop & `390×844` mobile) ngày `2026-12-23`. Chỉ ghi nhận những gì quan sát được từ code và màn hình thật.

---

## 1. Hệ thống dùng chung (Global Design & Motion System)

### Màu sắc & Chất liệu
| Token / Bề mặt | Giá trị | Vai trò |
| :--- | :--- | :--- |
| `--paper` | `#fff` | Nền Home, panel trái `/objects` ở chế độ cover, nền Filmstrip |
| `--off-white` | `#FAF9F6` | Nền `/about`, panel trái `/objects/<slug>` gallery, nút đóng `×` |
| Objects backdrop | `#D2CEC9` | Nền xám xi măng ấm lộ ra sau panel phải `/objects` |
| `--ink` | `#1A1A1A` | Màu chữ chính |
| `--muted` | `#797979` | Chữ phụ |
| `--line` | `rgba(20, 20, 20, .19)` | Đường kẻ mảnh editorial |
| `--red` | `#ad2733` | Accent chọn danh mục con, `::selection`, `focus-visible` |
| `.site-grain` | SVG `feTurbulence`, `opacity: .026` | Hạt film phủ toàn màn hình (`contain: strict`, `translateZ(0)`) |

### Typography
- **Display (`--display`)**: `Bricolage Grotesque` (fallback `Be Vietnam Pro`) — tiêu đề `/objects`, menu gallery, bộ đếm số lượng lớn, wordmark.
- **Sans (`--sans`)**: `Be Vietnam Pro` — nội dung chính, navigation, nhãn cursor, metadata.
- **Serif (`--serif`)**: `Fraunces` — nhãn metadata (`dt`) ở trang `/about`.
- **Mono**: `ui-monospace, 'SFMono-Regular', 'JetBrains Mono', Consolas, monospace` — đồng hồ `Ho Chi Minh`, nút `VN / EN`, chỉ số `[01]`, `[02]` ở gallery.

### Header & Navigation
- Logo `.site-header .brand img`: `52×48px` desktop (`42×39px` mobile `<=620px`), cố định góc trên trái (`top: 19px; left: 2%`).
- Menu `.main-nav`: `font-weight: 500; letter-spacing: -.05em;`, cố định góc trên phải (`top: 31px; right: 2%`), `mix-blend-mode: difference`.
  - Ở các trang phụ thường (`/about`, v.v.): mục không active giảm còn `opacity: .26`.
  - Ở `/objects` & `/objects/<slug>`: toàn bộ mục giữ `opacity: 1` phản màu trắng thuần với `mix-blend-mode: difference`, mục `tác phẩm,` được nâng cấp bằng gạch chân `2px` (`a[href='/objects']::after`).

### Con trỏ thống nhất (`GlobalCursor`)
Đã gộp thành **1 phần tử DOM duy nhất** (`src/core/interaction/GlobalCursor.tsx`) dùng chung cho **Home, `/objects`, `/about` và toàn bộ trang phụ** (đã xoá `.custom-cursor` riêng của Home).

| Trạng thái | Kích thước / Hình dạng | Timing & Easing |
| :--- | :--- | :--- |
| Mặc định (`default`) | Vuông `12×12px`, `border-radius: 0` | `FREE_POS_LAMBDA = 28` |
| Hover ảnh (`expand` / `ring`) | Tròn `20×20px`, `border-radius: 50%` | `easeInOutCubic`, `0.5s` vào / `0.42s` ra (đồng pha `width`, `height`, `border-radius`) |
| Nhãn hover (`.global-cursor__label`) | `13px`, `font-weight: 600`, in hoa, bên phải cursor (`left: 22px`) | `opacity .28s ease`, `transform .36s cubic-bezier(.16, 1, .3, 1)` |
| Hover nút menu (`snap`) | Hút nam châm vào hộp chữ nút, `border-radius: 0` | Lead-in `115ms`, exit hold `95ms`, `PULL_POS_LAMBDA = 18`, `EXPAND_SIZE_LAMBDA = 11`, `SHRINK_SIZE_LAMBDA = 13`, thoát từ hình tròn `0.16s` |
| Hover chữ có thể bôi đen (`caret`) | Thanh dọc `3.5px × [20..84]px` | `CARET_SIZE_LAMBDA = 16` |

### Smooth Scroll & Accessibility
- Dùng `Lenis` (`autoRaf: false`, đồng bộ `gsap.ticker`) ở Home (`lerp: 0.1`, `wheelMultiplier: 0.9`), `/about` (`lerp: 0.1`, `wheelMultiplier: 0.95`) và panel phải của `/objects/<slug>` gallery.
- Có đầy đủ nhánh `@media (prefers-reduced-motion: reduce)` tắt/giảm animation, clip-path, shader và `useReducedMotion()`.
- Có `focus-visible` outline `2px solid var(--red)`.

---

## 2. Review Home Page (`/`)

### Layout & Bố cục
- Canvas **gallery tự do** (`free-gallery`) gồm **24 tile ảnh** (6 `opening-image` hiển thị ngay ở màn đầu), không có đường lưới cứng, bố trí thủ công theo toạ độ % trong `src/features/home/config/gallery-layouts.ts` cho 3 breakpoint (`desktop`, `tablet`, `mobile`).
- Wordmark `vinhtien.studio` đặt chính giữa khung đầu (`top: 49%`), tách 2 lớp (`hero-wordmark-back` `.studio` và `hero-wordmark-front` `vinhtien`) để giao cắt với ảnh.
- Corner bar cố định góc dưới (`VN EN` + `Ho Chi Minh HH:MM:SS` bên phải, copyright/legal giữa).
- Không có overflow ngang (`scrollWidth <= innerWidth`).

### Animation & WebGL Effects
1. **Wordmark Intro (`useHomeWordmarkIntro.ts`)**:
   - Chạy bằng WAAPI trên chính DOM resting (không clone node): bắt đầu `scale(1.36)`, `"vinhtien"` wipe xuống từ trên + `".studio"` wipe lên từ dưới (`920ms`, `cubic-bezier(0.16, 1, 0.3, 1)`), giữ nhịp `170ms`, sau đó zoom về `scale(1)` (`700ms`, `cubic-bezier(0.65, 0, 0.35, 1)`). Vô hiệu hoá cursor trong lúc intro.
2. **Gallery Drop-In (`gallery-drop-transitions.ts`)**:
   - Các ảnh visible rơi từ trên xuống bằng WAAPI `translate3d` + `scale(0.985 -> 1)` + `opacity` với delay/duration giả ngẫu nhiên xác định (`pseudoRandom`), chỉ chạy trên GPU compositor thread.
3. **Scroll Image Distortion WebGL (`scroll-image-distortion.ts`)**:
   - Uốn mép ngang toàn màn hình theo vận tốc scroll (`maxCurl: 0.0486`, bão hoà ở `800px/s`, giữ `48ms`, attack `25ms`, release `175ms`, profile `1 - sqrt(1 - y^2)`).
   - Giới hạn texture `1024px`, budget `96MB`, `maxDpr: 1.5` để giữ mượt.
4. **Stochastic Diffusion Hover WebGL (`stochastic-diffusion.ts`)**:
   - Khi rê chuột vào ảnh, tạo vùng tán xạ nhiễu simplex `snoise` xung quanh cursor (`circleScale: 15.0`, `displacementScale: 0.0028`, vùng rõ tâm `14px`, falloff `48px`, `hoverIn/Out: 0.58s power2.inOut`) kết hợp tilt nhẹ `±3.2°`.
5. **Filmstrip Popup (`FilmstripOverlay.tsx`)**:
   - Reveal mở tâm đối xứng WebGL (`1.65s power3.inOut` vào / `0.68s power3.inOut` ra), hỗ trợ kéo/wheel/Focus Mode phím mũi tên, HUD đáy lưới `703fr / 977fr`.

### Điểm mạnh
- Nhịp bố cục thoáng, mang tinh thần triển lãm nghệ thuật cao cấp, không giống template web doanh nghiệp thông thường.
- Chuyển động có chiều sâu kỹ thuật (WAAPI + Lenis + 2 WebGL shaders tách bạch rõ trách nhiệm) và xử lý giới hạn DPR/texture hợp lý.
- Cursor & góc dưới đồng bộ sắc nét, không có ghost cursor sau khi gộp về `GlobalCursor`.

### Vấn đề quan sát được trên ảnh render (`1440×900`)
- **Độ đọc của menu góc trên phải**: Menu `tác phẩm, dự án, giới thiệu, liên hệ.` đè trực tiếp lên vùng mái nhà/tán cây có độ tương phản cao của ảnh `slot-00-koi-courtyard` & `slot-01-combo-bao` (`y: -6%`), khiến `mix-blend-mode: difference` bị loang chữ trắng-đen khó đọc cục bộ.
- **Độ đọc wordmark tại điểm cắt**: Phần chữ `vinh` màu xám xanh đè trực tiếp lên gạc hươu và nền tán cây sáng/tối hỗn hợp của `slot-02-deer-hero` làm mất độ sắc nét của tên thương hiệu ở khung đầu.
- **Chạm sát clock góc dưới phải**: Cạnh đáy ảnh `slot-04-corinthian` chạm gần sát chữ `Ho Chi Minh 10:56:37`, tạo vùng đè chữ đen lên mảng bóng tối ảnh.

### Đề xuất cải thiện
- Nới nhẹ toạ độ `y` hoặc thu nhỏ `slot-01-combo-bao` / thêm vùng đệm mờ cực nhẹ phía trên góc phải khi có ảnh đi qua sau menu (hoặc hạ nhẹ độ sáng tối cục bộ).
- Tăng độ tách lớp của `vinhtien` so với ảnh hươu (điều chỉnh nhẹ `x` của `slot-02-deer-hero` hoặc tăng contrast phần `.hero-wordmark-front`).
- Cân chỉnh nhẹ vị trí `slot-04-corinthian` (hoặc đặt `mix-blend-mode: difference` cho `.home-corner-bar__clock` khi bị ảnh lướt qua).

---

## 3. Review Objects Page (`/objects` — Cover Showcase)

### Layout & Bố cục (`1440×900`)
- Bố cục chia đôi **editorial split**: `41.85%` (`596px`) panel trái trắng `#fff` / `58.15%` (`820px`) panel phải ảnh cover, `gap: 8px`, `padding: 8px`, `border-radius: 8px`, nền ngoài `#D2CEC9`.
- Panel trái: tiêu đề `Tượng thú` (`Bricolage Grotesque`, `55.44px`, `font-weight: 600`) + bảng thông số 5 dòng (`THÔNG TIN`, `DANH MỤC`, `CHẤT LIỆU`, `SỐ LƯỢNG`, `ỨNG DỤNG`) ngăn bằng hairline `1px`.
- Panel phải: ảnh cover full-bleed kèm wheel-picker 2 cột ở giữa (tên loại bên trái, mô tả bên phải, vạch chia `15` tick ở tâm), chỉ số `01` bên trái và `12 TÁC PHẨM` bên phải.

### Animation & Effects
1. **Left Text Masked Wipe (`objectsRevealLTR` / `objectsOutroRTL`)**:
   - Intro & mỗi lần cuộn đổi danh mục đều dùng `clip-path: inset(...)` + `translate3d` (`0.92s`, `cubic-bezier(0.55, 0, 0.18, 1)`, stagger `0.04s * var(--i)`), divider kẻ ngang `scaleX` (`0.98s`).
2. **Wheel-Picker & Optical Zoom (`ObjectsExperience.tsx`)**:
   - Physics lò xo (`SPRING_SNAP_OMEGA = 7`, `SPRING_DRAG_OMEGA = 16`), zoom quang học khi scroll (`SCROLL_IMG_ZOOM = 1.4`), `RETREAT_IN_DUR = 0.8s` / `RETREAT_OUT_DUR = 0.8s`.
3. **Home → Objects / Return FLIP**:
   - Sử dụng compositor transform riêng (`.objects-slot-flip`, `.home-return-flip`) giữ nguyên vị trí ảnh bay mượt giữa Home và `/objects`.
4. **Header phản màu**:
   - Toàn bộ menu giữ `opacity: 1` với `mix-blend-mode: difference`, nổi bật cực rõ trên ảnh tối của panel phải, có gạch chân `2px` dưới `tác phẩm,`.

### Điểm mạnh
- Cảm giác sang trọng, gọn gàng, tỷ lệ `41.85% / 58.15%` tạo khung nhìn tạp chí rõ ràng.
- Wheel-picker tương tác trực tiếp bằng cả wheel và kéo thả rất có cá tính.
- Navigation đạt độ tương phản và phân cấp active tốt nhất trong cả 3 trang.

### Vấn đề quan sát được trên ảnh render
- **Tốc độ mở chữ bên trái khi mới vào `/objects` còn chậm (`1440×900` ở `t = 1000ms`)**: Trong ảnh chụp sau `networkidle + 1000ms`, tiêu đề `Tượng thú`, các nhãn (`THÔNG TIN`, `DANH MỤC`, `CHẤT LIỆU`...) và giá trị vẫn đang **bị cắt dở giữa chừng** bởi `clip-path` (`Tượng th`, `THÔNG TII`, `2 tác ph`). Điều này khiến lần mở trang trực tiếp có cảm giác hơi "lễ mễ" / chờ lâu.
- **Crop ảnh con sói trên cover `1440×900`**: Khung `820×884px` gần vuông khiến con sói (tỉ lệ ngang) bị cắt một phần đuôi trái và phần đầu/mõm phải khi dùng `cover` full-bleed. (Trong code `ObjectsExperience.tsx` có `syncLandscapeFit` cho tỉ lệ `> 1.25`, cần kiểm tra lại ngưỡng hoặc tỷ lệ ảnh sói hiện tại).
- **Mobile (`390×844`) — thiếu thông tin & crop quá chặt**:
  - `.objects-panel-left` bị `display: none` hoàn toàn dưới `900px` → người dùng điện thoại **không thấy tiêu đề danh mục, thông số, mô tả**.
  - Ảnh con sói trên mobile bị phóng cắt chỉ còn thân giữa và 1 chân sau; chữ wheel-picker đè mờ trên lông sói; mép thumbnail trên/dưới bị lọt khe sát viền viewport.

### Đề xuất cải thiện
- Rút ngắn delay/duration intro cột trái trên `/objects` (ví dụ `0.62s–0.72s`, bắt đầu sớm hơn ngay khi panel hiện) để chữ hiện đủ trong ~`0.7s–0.8s` đầu tiên mà vẫn giữ chất wipe mượt.
- Kiểm tra lại ảnh cover sói (`tuong-soi`) hoặc dùng `object-position` / `contain` cho desktop cover để giữ trọn đầu và đuôi sói.
- Bổ sung bản **mobile header/caption gọn** dưới `900px` (tên danh mục + số lượng + nút mở gallery) thay vì ẩn hoàn toàn `.objects-panel-left`.

---

## 4. Review Objects Collection Gallery (`/objects/<slug>`)

### Layout & Bố cục (`1440×900`)
- Morph mượt từ `41.85%` → `36%` (`513px`) panel trái nền `#FAF9F6`; panel phải mở rộng lên `903px` trong suốt trên nền `#D2CEC9`.
- **Panel trái cố định**:
  - Title `Tượng thú` morph lên cao (`scale(0.84)`) giữ mượt không nhảy dòng nhờ khoá `--title-rest-top` & `--meta-locked-w`.
  - Menu phân loại con kiểu `adriangnzl.es` căn giữa dọc: `[01] Tất cả [Tổng hợp]`, `[02] Xi măng [Thủ công]`, `[03] Composite [Nhựa nhẹ]`, `[04] Tham khảo [Minh hoạ]`, active màu đỏ `#ad2733`.
  - Bộ đếm số lượng lớn `18` (`clamp(72px, 10.5vw, 152px)`) ở góc dưới phải.
- **Panel phải**: lưới **3 cột bất đối xứng lặp lại** (`1-2-trống / trống-3-4 / 5-6-7`), ảnh `4:3`, `gap: 10px`, `border-radius: 10px`, scroll dọc bằng `Lenis`.
- Nút đóng `×` nổi (`42×42px`, `border-radius: 6px`, nền `#FAF9F6`) ở góc dưới phải.

### Animation & Effects
1. **Morph Transition khi mở / đóng gallery**:
   - `grid-template-columns` chuyển `0.9s cubic-bezier(0.65, 0, 0.16, 1)`.
   - Ảnh cover thu hồi bằng `clip-path` từ dưới lên (`objectsWsRetract 0.86s` / `objectsWsRestore 0.82s`).
   - Counter trượt dọc từ mặt nạ (`objectsCounterReveal 0.78s`).
2. **Subcategory Text Roll (`adriangnzl.es`)**:
   - Hiệu ứng lật từng ký tự bằng `text-shadow: 0 1.55em 0 #ad2733`, stagger `28ms/ký tự`, `0.85s cubic-bezier(0.16, 1, 0.3, 1)` + padding dọc bù dấu tiếng Việt.
   - 2 thumbnail preview rèm ngược chiều (`90ms` stagger) cho từng mục con (đã tắt riêng ở mục `Tất cả`).
3. **Scroll Reveal Tile (`quynh.moe/playground`)**:
   - Mỗi ô ảnh xuất hiện bằng `IntersectionObserver` trong container scroll phải: `scale(0) -> none`, `transform-origin: 100% 100%`, `1.4s cubic-bezier(0.22, 1, 0.36, 1)`, `opacity 0.9s`. Hover tile zoom nhẹ `scale(1.035)`.

### Điểm mạnh
- Đây là **màn hình có độ hoàn thiện thị giác và cảm xúc exhibition cao nhất toàn site**: nhịp trắng-xám-ảnh cực kỳ tinh tế, typo đẹp, chuyển động có bản sắc.
- Cách xử lý dấu tiếng Việt cho text-roll và khoá layout tránh nhảy giật title morph được làm rất kỹ.

### Vấn đề quan sát được trên ảnh render
- **Cắt đầu tượng ở một số ảnh dọc**: Vì dùng `object-fit: cover; object-position: center center` cố định cho mọi ô `4:3`, ảnh báo đốm (cột 2 hàng 1) bị cắt nửa đầu và ảnh tượng đất sét (cột 2 hàng 2) bị cắt phần trên cổ/đầu.
- **Mobile (`390×844`)**: Khi ẩn `.objects-panel-left`, mobile mất hoàn toàn thanh lọc subcategory (`Tất cả / Xi măng / Composite / Tham khảo`) và bộ đếm số lượng.
- **Nút đóng `×` khi cuộn qua ảnh sáng**: Bóng đổ `0 3px 14px rgba(0,0,0,0.08)` khá nhẹ; nếu scroll đúng góc ảnh trắng/xám nhạt phía dưới phải, nút có thể bị hoà nền.

### Đề xuất cải thiện
- Cho phép cấu hình `objectPosition` theo từng ảnh (hoặc mặc định `center 20%` cho ảnh tượng thú dáng đứng) để không bị cắt đầu tượng.
- Bổ sung dải filter ngang (scrollable chip/text row tối giản) trên mobile cho `/objects/<slug>`.
- Tăng nhẹ viền mảnh `1px solid rgba(26,26,26,0.08)` hoặc shadow cho `.objects-gallery-close` để luôn nổi rõ trên mọi màu ảnh.

---

## 5. Review About Page (`/about`)

### Layout & Bố cục (`1440×900`)
- Lưới editorial 2 vùng lớn (`minmax(240px, 3fr) minmax(0, 7fr)`, `gap: clamp(32px, 5vw, 80px)`), nền `--off-white` (`#FAF9F6`).
- **Cột trái (`.route-about__sticky`)**: sticky tại `top: 116px`, `min-height: min(554px, calc(100dvh - 200px))`, gồm accordion `CÂU CHUYỆN [ - ]` phía trên và cụm **Nghệ nhân / Vĩnh Tiến** phía dưới.
- **Cột phải (`.route-about__rail`)**: các chương (`figure` + `dl.route-about__meta`), ảnh khung dọc `4:5` bên trái và metadata 2 cột bên phải.
- **Đường chân chữ slide 1 đã căn chuẩn**: ở `1440×900`, `artistBottom` (`734px`) khớp chính xác `slide1Bottom` (`734px`) cho cả `VN` và `EN`.

### Animation & Effects
1. **Accordion câu chuyện**: CSS `grid-template-rows: 0fr -> 1fr` + `opacity` mượt (`0.8s cubic-bezier(.23, 1, .32, 1)`), hai dấu ngoặc `[ ]` khép vào `±5px` khi hover.
2. **Curtain Wipe hai lớp cho ảnh (`.about-reveal-media`)**: lớp giấy `#FAF9F6` + lớp mực `#141414` quét ngang (`scaleX`) mở ảnh kết hợp `translateX(-20%) scale(1.2) -> none` (`1.2s`).
3. **Line & Block Reveal cho chữ**: `.about-reveal-lines` (`1.6s`) và `.about-reveal-block` (`1.1s`) dùng mask `::before`/`::after` quét ngang từ trái sang phải kích hoạt bằng `IntersectionObserver`.

### Điểm mạnh
- Nhịp editorial rất tĩnh tại, sang trọng và dễ đọc.
- Cơ chế reveal giấy-mực nhất quán với tinh thần "từ vật chất thô đến tác phẩm".
- Căn chỉnh baseline giữa 3 cột trong slide 1 đạt độ chính xác cao và responsive tốt.

### Vấn đề quan sát được trên ảnh render
- **Màu chữ menu phụ hơi mờ**: Trên nền `#FAF9F6`, 4 mục menu không active (`opacity: .26`) hơi nhạt, giảm khả năng quét nhanh so với cách xử lý rõ ràng trên `/objects`.
- **Phong cách ảnh tư liệu bằng khen slide 1**: Ảnh có nền banner xanh đậm & chữ lớn (`THÔN TIÊU BIỂU; THI SÁNG TẠO SẢN P...`), tạo độ tương phản thẩm mỹ mạnh với toàn bộ tone tối giản ấm của web. (Do là ảnh tư liệu thật nên chỉ nên xử lý tinh tế về bố cục/tỷ lệ chứ không thay thế giả mạo).
- **Trình bày `Fraunces` (serif) + `Be Vietnam Pro` (sans)**: Phân vai đẹp, nhưng cần kiểm tra bộ font load thực tế để đảm bảo `Fraunces` luôn tải ổn định ở mọi trình duyệt (trong `homeStats`, Home không dùng `Fraunces` nên không nạp sẵn; ở `/about` được nạp đúng).

### Đề xuất cải thiện
- Nâng nhẹ độ rõ menu không active ở `/about` (ví dụ `opacity: .38` hoặc `.42` thay vì `.26`) để dễ đọc hơn mà vẫn phân biệt rõ mục active.
- Thêm caption ngắn hoặc tỉ lệ crop nhẹ gọn hơn cho ảnh bằng khen ở slide 1 nếu muốn giảm lấn át của mảng chữ xanh trên banner phía sau.

---

## 6. Ghi chú nhận diện chung (Logo)
- Logo đỏ `VT` hiện tại ở góc trên trái tạo điểm nhận diện thương hiệu thật, nhưng chất liệu đỏ bóng hơi cổ điển so với ngôn ngữ minimal/editorial (`#1A1A1A`, `#FAF9F6`, `#D2CEC9`, `#ad2733`). Về lâu dài, một phiên bản wordmark/crest điêu khắc đơn sắc (hoặc đỏ đất `#ad2733` phẳng) sẽ hoà quyện trọn vẹn hơn với toàn site.

---

## 7. Bảng ưu tiên đề xuất

| Mức độ | Hạng mục | Trang | Tác động |
| :--- | :--- | :--- | :--- |
| **P0** | Bổ sung hiển thị tên danh mục + bộ lọc tối giản trên mobile (`<=900px`) | `/objects`, `/objects/<slug>` | Khắc phục mất thông tin và mất lọc trên điện thoại |
| **P1** | Rút ngắn timing/delay intro chữ cột trái (`objectsRevealLTR`) | `/objects` | Tránh cảm giác chữ bị cắt dở sau 1s khi vào trang |
| **P1** | Căn `object-position` theo từng ảnh tượng dáng đứng trong gallery `4:3` | `/objects/<slug>` | Hết bị cắt đầu tượng báo / tượng đất sét |
| **P1** | Xử lý độ đọc menu góc trên phải & đồng hồ góc dưới phải khi ảnh giao cắt | Home (`/`) | Tăng readability ở khung đầu |
| **P2** | Điều chỉnh crop ảnh cover con sói trên desktop (`1440×900`) & mobile | `/objects` | Hiển thị trọn dáng tượng sói |
| **P2** | Tăng nhẹ `opacity` menu không active trên nền sáng (`0.26 -> ~0.40`) | `/about` | Dễ đọc hơn trên nền `#FAF9F6` |
| **P2** | Thêm viền mảnh/shadow rõ hơn cho nút `×` | `/objects/<slug>` | Đảm bảo độ tương phản khi scroll qua ảnh sáng |

---

## 8. Bảng tên gọi chuẩn các loại Animation & Effect đang dùng

| Tên gọi chuẩn (Design / Awwwards) | Tên trong code / Vị trí áp dụng | Cơ chế kỹ thuật |
| :--- | :--- | :--- |
| **Magnetic Morph Cursor** | `GlobalCursor` (Toàn site) | JS `requestAnimationFrame` exponential damping + `easeInOutCubic` cho vuông ↔ tròn (`12px ↔ 20px`), hút nam châm (`snap`) vào nút menu và `caret` theo chiều cao chữ |
| **Smooth Inertial Scroll** | `Lenis` (Home, `/about`, `/objects/<slug>`) | `lerp: 0.1` đồng bộ `gsap.ticker`, triệt tiêu khựng bánh xe chuột |
| **Split-Seam Masked Wipe & Zoom** | `useHomeWordmarkIntro` (Home `/`) | WAAPI `clip-path: inset(...)` + `translate3d` tách 2 nửa từ đường giữa (`920ms`), giữ `170ms` rồi zoom `scale(1.36 -> 1)` |
| **Deterministic Staggered Drop-In** | `animateGalleryDropIn` (Home `/`) | WAAPI GPU compositor `translate3d` + `scale(0.985 -> 1)` + `opacity` với delay/duration giả ngẫu nhiên theo index |
| **Velocity-Linked Edge Curl (WebGL)** | `scroll-image-distortion.ts` (Home `/`) | Fragment shader bẻ `screenUv.x` theo profile `1 - sqrt(1 - y^2)` tỷ lệ với vận tốc scroll (`Lenis`) |
| **Stochastic Noise Dispersion (WebGL)** | `stochastic-diffusion.ts` (Home `/`) | Fragment shader dùng `snoise` (2D Simplex Noise) + signed-distance circle quanh pointer (`14px` rõ tâm, `48px` falloff) |
| **Center-Outward Aperture Reveal** | `FilmstripOverlay` (Popup ảnh Home) | WebGL wipe mở đối xứng từ tâm ra ngoài (`1.65s power3.inOut` vào / `0.68s` ra) |
| **Shared-Element FLIP Transition** | `.objects-slot-flip`, `.home-return-flip` (Home ↔ `/objects`) | First-Last-Invert-Play trên GPU compositor (`transform` + `clip-path`) |
| **Directional Masked Wipe (LTR / RTL)** | `objectsRevealLTR` / `objectsOutroRTL` (`/objects`) | CSS `clip-path: inset(...)` + `translate3d` quét trái-sang-phải khi vào và phải-sang-trái khi đổi mục |
| **Spring Wheel-Picker & Optical Zoom** | `ObjectsExperience` (`/objects`) | Lò xo vật lý (`SPRING_SNAP_OMEGA = 7`, `SPRING_DRAG_OMEGA = 16`) + `SCROLL_IMG_ZOOM = 1.4` |
| **Split-Panel Morph & Cover Retract** | `.objects-panels` + `objectsWsRetract` (`/objects` ↔ `/objects/<slug>`) | Grid `41.85% -> 36%` (`0.9s`) kết hợp thu hồi cover bằng `clip-path` từ dưới lên (`0.86s`) |
| **Staggered Text-Shadow Roll** | `.objects-subcat-char` (`/objects/<slug>`) | Từng ký tự dùng `text-shadow: 0 1.55em 0 var(--red)` trượt dọc `translateY` với stagger `28ms/ký tự` |
| **Counter-Translating Curtain Reveal** | `.objects-subcat-curtain` (`/objects/<slug>`) | Khung ngoài trượt lên (`+100% -> 0`) cùng lúc ảnh bên trong trượt ngược xuống (`-100% -> 0`), stagger `90ms` |
| **Origin-Anchored Scale Reveal** | `.objects-gallery-media` (`/objects/<slug>`) | `IntersectionObserver` kích hoạt `scale(0) -> none` từ góc dưới phải (`transform-origin: 100% 100%`, `1.4s`) |
| **Two-Layer Curtain Wipe (Paper & Ink)** | `.about-reveal-media`, `.about-reveal-lines` (`/about`) | 2 lớp giả (`#FAF9F6` giấy + `#141414` mực) quét ngang qua `scaleX` / `translateX` khi vào viewport |
| **Grid-Row Accordion** | `.route-about__story-collapse` (`/about`) | CSS `grid-template-rows: 0fr -> 1fr` (`0.8s`) đóng mở mượt không cần đo `scrollHeight` bằng JS |
