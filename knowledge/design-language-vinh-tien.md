# Ngôn ngữ thiết kế Vĩnh Tiến: nghiên cứu hai reference

Ngày khảo sát: 2026-11-26. Người dùng chọn hai reference để định hướng thiết kế. Các đề xuất sau là diễn giải ban đầu cần được người dùng phản hồi; không phải specification đã duyệt.

## Immersive Garden — https://immersive-g.com/

**Quan sát trên desktop:** màn hình tải có logo, mô tả studio, số tiến trình; sau tải, bố cục ngang rất thoáng, nền trắng xám có cảm giác vật liệu và họa tiết nổi chìm nhẹ, chữ serif chính và nhãn sans nhỏ. Menu ở góc, liên kết dự án ở đáy. Sau cuộn xuất hiện khung hình lớn giữa màn hình, bao quanh bởi nền có họa tiết thực vật/chim như phù điêu. Sự đối lập giữa bề mặt gần như đơn sắc và hình ảnh tối tạo chiều sâu.

**Chưa xác minh:** chuyển động chính xác theo con trỏ, thời lượng/easing, công nghệ shader/WebGL, cảm ứng và mobile. Hình tĩnh không đủ chứng minh ánh sáng phản ứng chuột hay displacement. Cần kiểm tra nhiều vị trí con trỏ, quay màn hình, cuộn từng bước và các trạng thái thiết bị trước khi chốt.

**Đề xuất Vĩnh Tiến:** tường phù điêu riêng làm bằng hình chụp hoặc render tác phẩm có quyền sử dụng; hoa lá và thú nổi trên nền đá/sơn vôi; khung nội dung có thể mở ra cảnh thật của xưởng. Thử ánh sáng rê nhẹ bằng ảnh nhiều lớp trước, chỉ dùng shader nếu prototype chứng minh cần thiết; mobile và reduced-motion dùng ánh sáng cố định. Không tái tạo logo, bố cục hay hình nguồn nguyên bản.

## Buccellati Naturalia — https://www.buccellati.com/en_row/design-week

**Quan sát trên desktop:** sau chọn trang quốc tế, đầu trang có logo và menu trên nền trắng, kế tiếp video rộng với cảnh rừng tối, trăng sáng, tượng thú ánh kim và thực vật xanh; có điều khiển dừng và âm lượng. Phần câu chuyện bên dưới dùng cột ảnh và chữ serif lớn, khoảng trắng rộng; có video phỏng vấn, nội dung chế tác và liên kết sản phẩm. Tư liệu trang mô tả triển lãm vật lý theo ba miền rừng, núi, biển và có sắp đặt thực vật cùng can thiệp số.

**Chưa xác minh:** chi tiết animation theo cuộn, breakpoint mobile và cách tạo từng cảnh trong video. Không nhầm hình ảnh của triển lãm vật lý/video với hiệu ứng tương tác của website.

**Đề xuất Vĩnh Tiến:** dựng các không gian có bối cảnh khác nhau cho tượng thú, cảnh quan và vật liệu; xen cảnh rộng với macro bề mặt và câu chuyện nghệ nhân, rồi dẫn thẳng đến tác phẩm thật. Hero có thể dùng video quay sản phẩm thực với poster tĩnh, điều khiển dừng và mặc định im tiếng; nếu thiếu tài nguyên phù hợp thì giữ như giả thuyết, không gắn ảnh minh họa thành sản phẩm thực.

## Định hướng thử nghiệm

- Không khí: điêu khắc, thiên nhiên, thủ công, sang trọng tiết chế; giữ tác phẩm là trung tâm.
- Nhịp: không gian sáng tĩnh → hình ảnh triển lãm tối có chiều sâu → chi tiết vật liệu → thông tin và đường dẫn xem sản phẩm. Đây là phương án, không phải thứ tự bắt buộc.
- Hiệu ứng thử nghiệm: ánh sáng trên phù điêu, mở khung hình, chuyển cảnh theo cuộn nhẹ, video triển lãm và gallery bối cảnh. Với mỗi hiệu ứng ghi trigger, hành vi, cảm giác, nội dung phục vụ, chi phí, mobile, reduced-motion và cách kiểm chứng.
- Kiểm tra thẩm mỹ ngay cả khi tắt animation; đường đi đến sản phẩm phải rõ. Nguồn ảnh thực và quyền sử dụng là điều kiện để duyệt thiết kế cuối.

## Bybang — cursor và nhiễu ảnh

Ngày khảo sát trực tiếp: 2026-11-29, desktop trên https://bybang.co/.

**Quan sát:** Khi con trỏ đi vào tile ảnh, ảnh chuyển sang trạng thái hạt đen trắng dày; khi rời ảnh, ảnh hiển thị sạch trở lại. Custom cursor là hình vuông tương phản, có nhãn tên tile. DOM có canvas `.scroll-image-distortion` cố định phủ viewport; tile mang `data-image-distortion-ready="true"` ẩn phần ảnh DOM gốc khi canvas đảm nhiệm hiển thị. Trạng thái hover và rời tile được quan sát bằng rê chuột trực tiếp.

**Suy luận, chưa xác minh:** canvas có khả năng kết xuất biến dạng/hạt qua pipeline đồ họa như WebGL, nhưng chưa xác minh context hay shader. Ảnh chụp hover cho thấy một vùng quanh cursor ít nhiễu hơn; chưa đo được bán kính, feather hay công thức chính xác. Không khẳng định bản clone dùng cùng công nghệ.

**Áp dụng cho Vĩnh Tiến:** bản film-grain phủ ảnh đã được thay bằng stochastic spatial blur trong WebGL fragment shader. Mỗi fragment lấy một texture sample với offset ngẫu nhiên ổn định theo pixel; hai hash độc lập chọn góc và bán kính trong đĩa, còn GSAP đưa bán kính từ 0 tới giá trị hover rồi trở về. Màu hạt đến từ chính pixel lân cận, nên bề mặt đồng màu ít đổi trong khi tương phản như mép kiến trúc bị khuếch tán rõ hơn. Color grain tùy chọn mặc định bằng 0; không thêm displacement lỏng, RGB split hay flicker. Chỉ chạy trên desktop fine pointer và được bỏ qua khi reduced-motion bật. Đây là triển khai theo đặc tính đích người dùng mô tả, không khẳng định là shader nội bộ của Bybang.
