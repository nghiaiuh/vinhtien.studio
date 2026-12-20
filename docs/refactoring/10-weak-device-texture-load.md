# Kiểm tra tải texture trên cấu hình giả lập yếu

## Điều kiện

Production Next.js, Chromium headless, Intel UHD qua ANGLE/D3D11, DPR 1, cache mới mỗi lượt, CPU throttling 4× qua CDP. Hai profile: desktop 1280 × 720 với hover + wheel, và mobile 390 × 844 với touch giả lập. Mỗi profile chạy ba lượt trước và ba lượt sau, cùng script `scripts/measure-texture-load.cjs`, cùng kịch bản đi từ hero vào gallery. Đây không phải thiết bị thực, không giả lập GPU yếu, bộ nhớ thấp, pin hoặc mạng chậm. Các số là số đo lab có instrumentation, không phải field data.

## Kết quả

| Chỉ số | Desktop trước | Desktop sau | Mobile trước | Mobile sau |
| --- | ---: | ---: | ---: | ---: |
| Upload `texImage2D` chậm nhất, khoảng 3 lượt | 144–154 ms | 50–89 ms | 115–154 ms | 37–43 ms |
| Frame dài nhất, khoảng 3 lượt | 145–182 ms | 85–133 ms | 121–164 ms | 42–79 ms |
| Frame trên 33,4 ms, số lượng từng lượt | 12 / 9 / 12 | 10 / 12 / 13 | 5 / 8 / 5 | 8 / 4 / 7 |
| Lệnh resize canvas trong kịch bản | 10 mỗi lượt | 0 | 10 mỗi lượt | 0 |

Thời gian upload là thời gian đồng bộ của lời gọi JavaScript `texImage2D`, không phải toàn bộ thời gian GPU. Frame là khoảng giữa các callback RAF trong kịch bản; các khoảng đo phụ thuộc tốc độ refresh và chịu overhead đo. Số frame chậm không giảm ổn định và frame cực đại vẫn vượt ngưỡng 33,4 ms, nên không thể kết luận hết giật. Số liệu thô: `texture-load-weak-before.json` và `texture-load-weak-after.json`.

## Thay đổi và đánh đổi

Hai bản WebP thu nhỏ trước (768 và 1024 cạnh dài) được tạo từ ảnh catalogue hiện có; bộ đầy đủ gồm 28 file, khoảng 1,14 MiB trên đĩa. Renderer tải biến thể phù hợp thay vì resize từ ảnh gốc trong lúc cuộn, đồng thời vẫn giữ cache LRU và fallback về ảnh gốc nếu file biến thể không tải được. Điều này tạo thêm request và dữ liệu tải so với việc chỉ dùng một ảnh; chưa đo tác động mạng chậm. Các file mới chỉ là dẫn xuất của tư liệu hiện có, không đại diện sản phẩm Vĩnh Tiến. Chạy `python scripts/generate-texture-variants.py` sau khi cập nhật catalogue; cần Pillow và giữ bằng chứng nguồn gốc tại `docs/assets/sculpture-sources.md`.

Một thử nghiệm `createImageBitmap` trực tiếp từ thẻ ảnh đã bị loại: dù upload đo được ngắn hơn, frame cực đại desktop tăng lên 273–303 ms trong ba lượt (`texture-load-weak-bitmap-image-candidate.json`). Một lượt thử `image.decode()` cũng không cải thiện (`texture-load-weak-decode-candidate.json`); không áp dụng các phương án này.

Ảnh hover trước/sau được xem ở 1280 × 720: cùng khung và hướng; sai khác pixel trung bình khoảng 0,55/255 do resize/mã hóa lại, không phải so sánh đồng nhất tuyệt đối. Kiểm thử cache bao gồm LRU, pinning, dispose và fallback; kiểm thử browser chặn mọi request biến thể để xác nhận ảnh gốc vẫn hoạt động. Các hành trình tương tác cần tiếp tục kiểm thử trên thiết bị vật lý và mạng đại diện.
