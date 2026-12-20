# Navigation và chuyển cảnh

```mermaid
flowchart LR
 H[Home] --> A[About]
 H --> P[Projects]
 H --> O[Objects]
 P --> D[Chi tiết Cortaderas]
 D -->|Close| P
 H --> C[Contact region]
 H --> R[Careers region]
```

**[Q]** Chọn About đổi URL `/about`; chọn Cortaderas tạo `/projects/cortaderas`. Trong chuyển trạng thái, DOM có nội dung cũ trong thời gian ngắn và nút có thể disabled. Contact/Careers hiện region trong cùng khung giao diện; ảnh và danh sách phía sau được thấy trong một ảnh chụp. Không đủ bằng chứng mô tả chính xác visual transition overlay, shared-element hay browser history.

**[ĐX]** Nếu tái dựng một trải nghiệm riêng, mô hình hóa router state, dialog state và animation lifecycle riêng; close phải trả focus và deep link phải mở được trực tiếp. Chưa xác minh Bybang có toàn bộ hành vi đó.
