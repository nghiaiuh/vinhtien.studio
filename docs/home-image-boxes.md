# Hướng dẫn chỉnh box ảnh Home

Tất cả box nằm trong danh sách `homeBoxes` tại `src/features/home/config/gallery-layouts.ts`. Thêm, xóa hoặc chỉnh trực tiếp một object trong danh sách này. Các danh sách bên dưới `// Derived data` được tạo tự động, không cần sửa.

Mỗi box cần `id` duy nhất. `exhibitId` là ID tác phẩm trong `src/foundation/works-data.ts`; `imageIndex` chọn ảnh từ mảng `images` (0 là ảnh đầu, 1 là ảnh thứ hai).

## Thêm box ở cảnh mở đầu

Thêm vào `homeBoxes` (cảnh mở đầu dùng `scene: 0`):

```ts
{
  area: 'gallery',
  scene: 0,
  id: 'hero-moi',
  exhibitId: 'huou-trong-vuon-tham-khao',
  desktop: { anchor: 'left', x: '10%', y: '20%', size: '30%', scale: 1 },
  tablet:  { anchor: 'left', x: '8%', y: '18%', size: '28%', scale: 1 },
  mobile:  { anchor: 'right', x: '5%', y: '30%', size: '35%', scale: 1 },
},
```

`anchor` chọn mép trái (`left`) hoặc phải (`right`) làm mốc đo `x`; `y` là vị trí dọc. `size` là chiều cao trên desktop/tablet và chiều rộng trên mobile. `scale` mặc định là 1: 1.2 lớn hơn 20%, 0.8 nhỏ hơn 20%. Có thể thêm `imageIndex`; nếu bỏ, box dùng ảnh chính của tác phẩm.

`desktop` áp dụng từ 901 px, `tablet` từ 621–900 px, `mobile` từ 620 px trở xuống. Đặt `mobile: null` để ẩn box trên mobile.

## Thêm box gallery

Thêm object vào cùng danh sách `homeBoxes`:

```ts
{
  area: 'gallery',
  scene: 1,
  id: 'gallery-moi',
  exhibitId: 'huou-trong-vuon-tham-khao',
  imageIndex: 0,
  desktop: { x: '50%', y: 25, height: '45vh', maxWidth: '35vw', scale: 1 },
  compact: { x: '48%', y: 30, height: '28vh', maxWidth: '40vw', scale: 0.9 },
},
```

Mọi box đều thuộc cùng gallery và vòng cuộn. Các box có cùng `scene` thuộc cùng một cảnh; dùng số nguyên từ 1 trở lên cho các cảnh sau cảnh mở đầu. Cảnh được sắp theo số, số không có box sẽ được bỏ qua. Để tạo cảnh mới, chọn số `scene` mới; không cần chỉnh số lượng cảnh.

`x` tính từ mép trái. `y` là số 0–100 theo phần trăm chiều cao cảnh, không có dấu `%` hay dấu nháy. `height` là chiều cao cơ sở; `maxWidth` giới hạn chiều rộng; `scale` nhân cả hai. Có thể dùng `px`, `vh`, `vw` hoặc `clamp(...)`. `desktop` áp dụng trên 900 px; `compact` từ 900 px trở xuống. Bỏ `compact` để dùng lại `desktop`.

## Xóa hoặc chỉnh box

Xóa toàn bộ object có `id` tương ứng khỏi `homeBoxes`; kiểm tra dấu phẩy và ngoặc. Nếu một cảnh không còn box, cảnh đó tự biến mất. Để chỉ ẩn box Hero trên mobile, đặt `mobile: null`.

Ví dụ, sửa phần `desktop` của box `main` để dịch sang phải, xuống dưới và phóng 10%:

```ts
desktop: {
  anchor: 'left',
  x: '25%',
  y: '30%',
  size: '54%',
  scale: 1.1,
},
```

Với `anchor: 'left'`, tăng `x` dịch sang phải; với `anchor: 'right'`, tăng `x` dịch sang trái. Chỉnh các kích thước màn hình còn lại nếu cần.

## Dùng ảnh mới và kiểm tra

1. Đặt ảnh vào `public/images/`.
2. Trong `src/foundation/works-data.ts`, sao chép một tác phẩm hiện có và cập nhật đầy đủ thông tin, đặc biệt `id`, `image`, `images`; lưu bằng chứng nguồn gốc và quyền sử dụng.
3. Thêm box trong `homeBoxes` với `exhibitId` và `imageIndex` tương ứng.
4. Chạy `npm run dev`, mở `http://localhost:3000` để xem desktop/mobile. Chạy `npm run test:home-layout` để kiểm tra cấu hình.

Nếu `exhibitId` hoặc `imageIndex` không hợp lệ, trang báo lỗi kèm ID box. Khi cập nhật catalogue, tạo lại ảnh tối ưu WebGL bằng `python scripts/generate-texture-variants.py` (cần Pillow); nếu thiếu biến thể, renderer dùng ảnh gốc.
