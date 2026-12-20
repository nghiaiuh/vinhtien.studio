# Hiệu ứng hình ảnh

**[Q]** Trên nền sáng có cảm giác hạt/kết cấu nhẹ trong ảnh chụp; ảnh xuất hiện tách rời với nhiều tỷ lệ và crop. Chữ h2 chi tiết bị cắt theo cạnh viewport. Ảnh chụp không chứng minh đó là noise shader, texture, CSS filter hay artifact trình duyệt.

**[S]** Tên rất lớn có thể dùng overflow clipping; cần xem computed overflow trên ancestor trước khi kết luận. Không có bằng chứng trực tiếp cho WebGL, Three.js, displacement, shader, blend mode, image sequence hay motion blur. Không nên tái dựng chúng như yêu cầu đã xác minh.

**[ĐX]** Prototype dùng ảnh tối ưu + object-fit, overflow hidden cho headline và một texture có thể tắt. Ngân sách hiệu năng cần đo với ảnh thật và thiết bị đích; không tự đưa ra FPS.
