# Trải nghiệm cuộn

**[Đ]** Sau một thao tác cuộn xuống trên Home, DOM cho `scrollY=18504`, `documentElement.scrollHeight=51054`, `innerHeight=818` tại innerWidth khoảng 1309; ảnh ở khung hình thay đổi. Giá trị là snapshot một phiên, có thể do cấu trúc lặp và không đại diện cho chiều dài nội dung duy nhất.

**[Q]** Trường ảnh ở các vị trí khác nhau khi duyệt trang. **[?]** Chưa kiểm tra có thật là scroll vô hạn, tốc độ nội suy, hijacking, pin, horizontal scrolling hay scroll restoration; không thể suy đoán chỉ từ chiều cao. Thao tác cuộn trong khi loader chạy không hợp lệ và không dùng làm bằng chứng.

**Đo thêm:** detail Cortaderas có `aside` 6210px ở viewport 1440×900; sau một thao tác scroll xuống nhiều lần đến cuối, URL trở về `/`, `scrollY=0`, document height 900px. Đây có thể là tự đóng/lỗi/lifecycle của site; chỉ một lần, chưa xác định trigger. Đánh dấu cần tái hiện, không mô tả như behavior chính thức.

## Quy trình còn thiếu

Kiểm tra cuộn chậm/nhanh/ngược, dừng giữa đoạn, refresh ở giữa, resize và 0/25/50/75/100% kèm timestamp, vị trí và phần tử. So sánh thay đổi `scrollY`, bounding rect và transform; quan sát xem ảnh có lặp. Tiến hành trên desktop và touch thật. Chưa có dữ liệu để điền bảng mốc một cách trung thực.
