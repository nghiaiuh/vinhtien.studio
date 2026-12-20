# Kết quả refactor và đo chuyển động — 30/11/2026

## Điều kiện đo

Production build, route `/`, Chromium headless 1440 × 900, DPR 1, context mới/cold cache mỗi lượt; GPU được trình duyệt báo là Intel UHD Graphics qua ANGLE/D3D11. Kịch bản: đợi preloader và warm, hover hero, cuộn vào gallery rồi cuộn tiếp. Ba lượt `scripts/measure-motion.cjs` trước và sau; `scripts/measure-gpu.cjs` chạy một lượt mỗi phiên bản. Máy và môi trường đều là lab, không đại diện field data hay các thiết bị khác. Không dùng CPU throttling.

| Chỉ số | Trước | Sau |
| --- | ---: | ---: |
| Texture RGBA ước tính sau warm | 61,8 MiB | 23,1 MiB |
| Texture RGBA ước tính cuối kịch bản | 61,8 MiB | 26,5 MiB |
| RAF trung bình, khoảng ba lượt | 6,12–6,35 ms | 6,37–6,71 ms |
| RAF p95, khoảng ba lượt | 6,2–6,3 ms | 6,2–6,7 ms |
| GPU `drawArrays` p95 (một lượt) | 0,713 ms | 0,711 ms |
| GPU `drawElements` p95 (một lượt) | 0,176 ms | 0,172 ms |

Các kết quả texture là `width × height × 4` của các texture đã upload trừ các texture đã xóa; không bao gồm framebuffer, driver, compositor, các loại resource GPU khác. Sau thay đổi, peak quan sát được trong kịch bản là 27,9 MiB do upload trước khi eviction. Thời gian GPU lấy từ `EXT_disjoint_timer_query`, loại mẫu disjoint, tính trên từng lệnh draw, không phải tổng GPU time mỗi frame; bản thân việc đo có overhead. Số lượt GPU ít, không đủ chứng minh thay đổi tốc độ GPU. Một lượt sau thay đổi có bốn khoảng frame trên 33,4 ms và maximum 60,5 ms; hai lượt còn lại không có khoảng trên 33,4 ms. Tải texture theo nhu cầu có thể gây khựng khi ảnh xuất hiện lần đầu; cần kiểm tra trên thiết bị yếu trước khi coi đây là cải thiện về độ mượt.

Số liệu thô nằm trong `motion-baseline.json`, `motion-after.json`, `gpu-baseline.json`, `gpu-after.json`. Tham số trong file do script ghi lại; trường renderer quan sát từ WebGL là nguồn xác định GPU. Cờ Chromium cho phép SwiftShader fallback nhưng renderer thực tế trong lần chạy là Intel.

## Tổ chức và xác minh

- `useHomePointerEffects` và `useHomeScrollDistortion` tách khỏi hook điều phối; giữ thứ tự hook, state và cleanup. Cache texture dùng LRU và pin texture đang hover; ảnh gallery tải theo nhu cầu.
- CSS được tách thành các cụm theo thứ tự cascade gốc và import tuần tự từ layout. Ảnh chụp desktop trước/sau `/about` và `/projects` giống từng pixel; `/contact` chỉ khác mức trung bình 0,0001/255. Ảnh gallery chụp trong lúc cuộn không phải baseline ổn định, nên không dùng để kết luận so sánh pixel.
- `scripts/test-texture-cache.cjs` kiểm tra eviction, pinning và disposal; `scripts/check-architecture.cjs` kiểm tra ranh giới import; bộ `verify-interactions` và `verify-webgl-gallery` kiểm tra hành vi trình duyệt.

Chưa có kết quả trên GPU/thiết bị yếu hoặc touch vật lý. Touch giả lập, fallback WebGL và đo lab không thay thế kiểm thử thực tế; cần đo lại sau khi có thiết bị đại diện.
