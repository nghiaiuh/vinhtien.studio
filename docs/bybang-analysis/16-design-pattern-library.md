# Pattern có thể tái sử dụng

## 1. Trường tác phẩm phân tán

**Nguyên tắc [S]:** phân bố ảnh không đồng đều quanh một mốc trung tâm để tạo cảm giác triển lãm. **Phù hợp:** nghệ thuật, kiến trúc có ảnh mạnh. **Không phù hợp:** nhiệm vụ tra cứu cần quét nhanh hoặc nội dung ít. **ĐX kỹ thuật:** danh sách item có tọa độ chuẩn hóa, dùng CSS grid/absolute theo từng breakpoint và button có nhãn; `map(items, renderTile)`. **Sai lầm:** xếp ngẫu nhiên gây đè chữ hoặc lặp không kiểm soát. **Hiệu năng:** giới hạn số ảnh đồng thời và lazy-load.

## 2. Chỉ mục + ảnh xem trước

**Nguyên tắc [S]:** chữ là hệ điều hướng, ảnh cung cấp bằng chứng trực quan. **Phù hợp:** catalog gọn; **không phù hợp:** quá nhiều mục không có tìm kiếm. **ĐX:** `active = focus ?? hover ?? selected; renderPreview(active)`; phải hỗ trợ focus và click/touch. **Sai lầm:** chỉ có hover, ảnh thay đổi gây nhấp nháy. **Hiệu năng:** preload ảnh lân cận có giới hạn.

## 3. Tên tác phẩm tràn khung

**Nguyên tắc [S]:** đặt headline vượt viewport như tín hiệu thay đổi quy mô. **Phù hợp:** trang chi tiết ít chữ; **không phù hợp:** tên dài cần đọc trọn ngay. **ĐX:** text thật cho screen reader, lớp trang trí clipped; `overflow: clip` và điều chỉnh responsive. **Sai lầm:** chỉ hiển thị tên bị cắt hoặc làm tràn ngang tài liệu. **Hiệu năng:** hạn chế animate layout/blur lớn.

## 4. Lớp nội dung giữ ngữ cảnh

**Nguyên tắc [S]:** giữ dấu vết màn trước khi mở chi tiết/form. **Phù hợp:** xem nhanh; **không phù hợp:** luồng dài/phức tạp cần đường dẫn riêng rõ. **ĐX:** route + dialog state, focus management, Escape/back; `open(id) → route → focus(detail)`. **Sai lầm:** vô hiệu nội dung nền mà không khôi phục focus. **Hiệu năng:** unmount phần nặng sau exit và hỗ trợ reduced motion.
