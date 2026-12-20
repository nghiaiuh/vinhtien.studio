# Hiệu năng

Chưa đo được LCP, CLS, INP, frame rate, thời gian main thread, kích thước bundle/ảnh/video, network waterfall hoặc GPU. Không đưa ra số dự đoán thay số đo.

**[Q]** Có loader hiển thị tiến trình; có stylesheet, bundle và beacon được DOM liệt kê. Số 100 không chứng minh toàn bộ tài nguyên đã tải. Một ảnh chụp có nhiều dự án đồng thời và cây accessibility chứa nút trùng lặp: cần đo số node thực, request và tác động trước khi đánh giá hiệu năng.

**Kế hoạch đo:** Chrome DevTools Performance/Network với cache cold/warm, Lighthouse lab kèm thiết bị/mạng, field INP nếu có dữ liệu đủ; ghi nguồn, thời điểm, phân vị và điều kiện. Dùng PerformanceObserver cho LCP/CLS nếu được công cụ hỗ trợ; INP không lấy từ một lần tải không có tương tác. Đo ít nhất hai thiết bị và reduced motion.
