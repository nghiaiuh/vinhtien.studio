# Animation: kiểm kê có bằng chứng

| ID | Vị trí / trigger | Trạng thái quan sát / timeline | Các thông số chưa xác minh | Tin cậy |
|---|---|---|---|---|
| M01 | Tải Home | **[Q]** logo ở giữa và bộ đếm hiện số tiến trình rồi đạt 100; sau đó nội dung home hiện | thời gian, tỷ lệ progress với tải thật, easing | cao về trạng thái, thấp về kỹ thuật |
| M02 | Chọn About/Projects/Objects | **[Q]** URL/nút active thay đổi; có khung hình cũ xuất hiện trong lúc nội dung mới chưa tới; sau đó nội dung mới | duration, delay, transform, timeline chính xác | trung bình |
| M03 | Chọn dự án từ danh sách | **[Q]** nút danh sách tạm disabled; complementary với tên lớn, chi tiết và Close xuất hiện, URL đổi | exit/entry, easing, shared element, replay | cao cho trạng thái, thấp cho cơ chế |
| M04 | Click menu mobile | **[Q]** menu → close, aria expanded và danh sách điều hướng hiện | duration/easing; đóng bằng Escape | cao cho trạng thái |
| M05 | Cuộn Home | **[Q]** ảnh hiển thị khác ở vị trí cuộn xa, wordmark/navigation vẫn hiện trong ảnh chụp | tốc độ tương đối, chiều chạy, scrub/reverse, pin | thấp về cơ chế |

Mọi thời lượng, delay, stagger, scroll start/end và library: **[?]**. Không đủ bằng chứng nhận diện parallax, GSAP, shader, displacement hoặc magnetic cursor. Không có timeline 0/25/50/75/100 đã đo; cần ghi video và đo frame trước khi viết lại.

**[ĐX]** Primitive độc lập có thể mô tả state `closed → entering → open → exiting → closed`; không xem đó là source/timing của Bybang.

## Bổ sung: số liệu CSSOM

Xem bảng đầy đủ ở [animation-css](evidence/animation-css.md). Marquee tiêu đề chi tiết có ramp 2.8s sau delay 2s, rồi loop linear 48s bắt đầu tại 4.8s; ảnh index vào trong .92s sau .15s; row có duration `.64s + index × 34ms`, delay `.26s + index × 58ms`. Ảnh About dùng scroll timeline `view()` range `entry entry 46%` khi browser hỗ trợ, có CSS reduced-motion. Legal dùng blur reveal/exit. Đó là khai báo CSS, không phải số đo video; thông số animation khác vẫn chưa xác minh.
