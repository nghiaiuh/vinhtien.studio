# Sitemap quan sát được

```text
Home /
├─ About /about → danh sách thành viên → nút mở ảnh thành viên
├─ Projects /projects → danh sách 8 mục → chi tiết dự án
│  └─ Cortaderas Norte /projects/cortaderas → Share / Close / gallery / Contact
├─ Objects /objects → danh sách 5 mục → chi tiết (chưa mở)
├─ Contact → form trong region (URL đích chưa xác minh)
├─ Careers → form trong region (URL đích chưa xác minh)
└─ Legal & Privacy (chưa mở)
```

**[Q]** Home có nút ảnh mang nhãn `Open …`; một số tên xuất hiện lặp lại trong accessibility tree. Các nút điều hướng là button, không phải toàn bộ là anchor. Chỉ xác minh trực tiếp các đường dẫn `/`, `/about`, `/projects/cortaderas`; hai đường danh mục ghi theo chuyển trang quan sát, cần kiểm tra trực tiếp URL khi tiếp tục. Không coi sơ đồ là danh sách đầy đủ trang công khai.

**Bổ sung:** cả 13 đường dẫn chi tiết trong danh mục và `/legal` đã được quan sát; xem [bảng kiểm kê](evidence/page-inventory-update.md). Mỗi trang mới được kiểm tra phần mở đầu và DOM, chưa kiểm tra từng section/gallery.
