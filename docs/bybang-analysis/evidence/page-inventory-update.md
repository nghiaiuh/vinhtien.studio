# Kiểm kê bổ sung — 28/11/2026

Đã mở đầu trang của 8 mục Projects và 5 mục Objects; chưa cuộn toàn bộ gallery hay kiểm tra mọi liên kết. Số ảnh là số phần tử `img` trong `aside` tại thời điểm đo, không phải số tệp đã tải hay slide duy nhất.

| Nhóm | Mục | Đường dẫn quan sát | Ảnh trong aside |
|---|---|---|---:|
| Projects | Cortaderas Norte | /projects/cortaderas | chưa đếm |
| Projects | Güemes Front | /projects/guemes-front | chưa đếm |
| Projects | Güemes in | /projects/guemes-in | 13 |
| Projects | Qubaa Landscape Interventions | /projects/qubaa | 15 |
| Projects | Fountain Residences | /projects/fountainresidences | 13 |
| Projects | AISEED Training | /projects/aiseed | 11 |
| Projects | CutterWay Housing | /projects/cutterway | 11 |
| Projects | BREMAR Apartments | /projects/bremar | 11 |
| Objects | RAW (Lamp) | /projects/raw | 8 |
| Objects | Carved Panels | /projects/noise | 8 |
| Objects | Shaping Waves | /projects/shapeofwater | 11 |
| Objects | Parametric Benches | /projects/benches | 11 |
| Objects | Revolve Lamps | /projects/revolve | 11 |

Đã mở `/legal`; trang nêu nội dung/nhận diện thuộc chủ site hoặc được cấp quyền và hạn chế sử dụng thương mại khi chưa có phép. Đây là tuyên bố từ trang, không phải giấy phép sao chép.

**Share:** tại Güemes Front click Share đổi accessible name thành `copied link`; clipboard và thời lượng feedback chưa đo. **Gallery:** click một ảnh mở `dialog`; snapshot ngay sau Escape vẫn còn dialog, chưa xác minh trạng thái cuối sau transition. **Ngôn ngữ:** chọn ESP tại Legal đổi nội dung và `html.lang=es`, URL không đổi; đã trả lại ENG. **Legal → Careers:** một phiên cho thấy form Careers hiện chồng lên Legal trong khi URL vẫn `/legal`; cần thử lại để phân biệt transition với lỗi. Không gửi form.

**Ảnh và recording:** đã quan sát screenshot trong trình duyệt, chưa lưu thành tệp. Thử browser-use với Chrome CDP riêng không thành công: daemon thiếu quyền ghi runtime mặc định; chuyển runtime vào workspace vẫn không khởi động, Chrome riêng không mở cổng CDP. Các tệp thử nghiệm đã được dọn. Không có screenshot/video trong hồ sơ.

## Chi tiết Cortaderas Norte — bố cục đã đo

Tại viewport thực 1440×900, route `/projects/cortaderas`, `aside` từ y=0 đến khoảng 6210px; document scrollHeight khoảng 6607px. Đây là phép đo DOM ở một trạng thái, không bao gồm sai số browser chrome/animation.

- Hero image: x=297, y≈651, 846×448 px.
- Hàng ảnh sau: hai cột x=297/736, gap ngang 32px; ảnh đầu 407×528 và 407×276 px.
- Ảnh tiếp theo: x=585, width 558px, height 712px; những hàng kế có ảnh full rộng 846px hoặc cột 558px, xen cặp cột 407px.
- Description/detail: metadata khoảng 230px ở trái và copy ở phải; ảnh đầu bắt đầu sau khoảng trắng lớn, nên nhịp trang rất thoáng.
- Header logo, Share/Close ở vị trí cố định khi cuộn. Screenshot ở scrollY≈1011 cho thấy đầu ảnh hero đã đi khỏi khung trên nhưng title/Share/Close vẫn hiện.
- Sau cuộn nhanh đến cuối, snapshot thấy trang đã trở về Home (`/`, scrollY=0, document height 900px), detail và nút close không còn. Chưa tái hiện đủ lần để kết luận đây là chủ ý hay tự đóng do load/navigation; cần xác minh lại.

Các số trên là một ví dụ được đo, không đại diện layout mọi dự án; các chi tiết khác có số lượng ảnh/metadata khác nhau.
