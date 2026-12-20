import type { ObjectsCategoryId } from '@/core/interaction/objects-entry-bridge';
import { exhibits, type Exhibit } from '@/foundation/works-data';

export type ObjectsCategoryEntry = {
  id: ObjectsCategoryId;
  indexLabel: string;
  title: string;
  subtitle: string;
  description: string;
  material: string;
  application: string;
  defaultImage: string;
  defaultExhibitId: string;
  workCount: number;
  collectionExhibit: Exhibit;
};

type RawCategorySpec = {
  id: ObjectsCategoryId;
  title: string;
  subtitle: string;
  description: string;
  material: string;
  application: string;
  defaultExhibitId: string;
  exhibitIds: string[];
};

const RAW_CATEGORIES: RawCategorySpec[] = [
  {
    id: 'tuong-thu',
    title: 'Tượng thú',
    subtitle: 'Điêu khắc tạo hình',
    description:
      'Tượng thú xi măng thủ công và composite được đắp nổi trực tiếp theo tỷ lệ giải phẫu tự nhiên, giữ bề mặt sắc nét và bền vững dưới thời tiết ngoài trời.',
    material: 'Xi măng thủ công & Composite',
    application: 'Sân vườn biệt thự, khu du lịch & công viên',
    defaultExhibitId: 'tuong-soi',
    exhibitIds: [
      'tuong-soi',
      'tuong-thu-composite',
      'tuong-ngua',
      'tuong-ha-ma',
      'tuong-rong',
      'tuong-ga',
      'tuong-kangaroo',
      'tuong-te-giac',
      'tuong-co-san-vuon',
      'tuong-trau-muc-dong',
      'huou-trong-vuon-tham-khao',
      'tham-khao-tuong-huou-san-vuon',
    ],
  },
  {
    id: 'phu-dieu-kien-truc',
    title: 'Phù điêu kiến trúc',
    subtitle: 'Hoa văn mặt dựng',
    description:
      'Phù điêu tường, đầu cột và phào chỉ kiến trúc được chạm đắp tỷ mỉ theo đường nét cổ điển lẫn đương đại, tạo chiều sâu ánh sáng cho mặt dựng công trình.',
    material: 'Xi măng đúc & chạm khắc thủ công',
    application: 'Mặt tiền biệt thự, tường rào & đại sảnh',
    defaultExhibitId: 'phu-dieu-kien-truc',
    exhibitIds: ['phu-dieu-kien-truc', 'tham-khao-phu-dieu-da'],
  },
  {
    id: 'canh-quan-san-vuon',
    title: 'Cảnh quan sân vườn',
    subtitle: 'Non bộ & mặt nước',
    description:
      'Tổ hợp hồ cá Koi, thác nước phân tầng và quần thể non bộ kết nối hài hòa giữa đá, cây xanh và kiến trúc sống, mang nhịp điệu thiên nhiên vào từng khoảng sân.',
    material: 'Đá tự nhiên, tiểu cảnh & hệ lọc Koi',
    application: 'Biệt thự sân vườn & không gian nghỉ dưỡng',
    defaultExhibitId: 'ho-ca-koi-viet-sing',
    exhibitIds: [
      'ho-ca-koi-viet-sing',
      'hon-non-bo-hon-3',
      'hon-non-bo-hon-4',
      'tham-khao-san-vuon-non-bo',
      'tham-khao-ho-koi-biet-thu',
    ],
  },
  {
    id: 'da-trang-tri',
    title: 'Đá trang trí',
    subtitle: 'Chế tác giả đá',
    description:
      'Đá tự nhiên tuyển chọn và kỹ thuật tạo vân giả đá nghệ thuật cho lối đi, áng nước và tiểu cảnh, tôn lên chất liệu nguyên bản mộc mạc và trường tồn.',
    material: 'Đá tự nhiên Phú Sơn & giả đá nghệ thuật',
    application: 'Lối đi, áng nước & điểm nhấn ngoại thất',
    defaultExhibitId: 'da-tu-nhien-phu-son',
    exhibitIds: [
      'da-tu-nhien-phu-son',
      'hon-gia-da',
      'hon-gia-da-ha-noi',
      'tham-khao-ang-nuoc-da-bazan',
    ],
  },
];

const exhibitById = new Map<string, Exhibit>(exhibits.map((e) => [e.id, e]));

export const OBJECTS_CATEGORIES: ObjectsCategoryEntry[] = RAW_CATEGORIES.map((spec, idx) => {
  const matchedExhibits = spec.exhibitIds
    .map((id) => exhibitById.get(id))
    .filter((item): item is Exhibit => Boolean(item));

  const defaultExhibit =
    exhibitById.get(spec.defaultExhibitId) ?? matchedExhibits[0] ?? exhibits[0];

  const allImages: string[] = [];
  const seen = new Set<string>();
  for (const ex of matchedExhibits) {
    for (const src of [ex.image, ...ex.images]) {
      if (src && !seen.has(src)) {
        seen.add(src);
        allImages.push(src);
      }
    }
  }

  const collectionExhibit: Exhibit = {
    id: `objects-${spec.id}`,
    title: spec.title,
    subtitle: spec.subtitle,
    category: 'Tác phẩm',
    group: 'object',
    year: '2026',
    place: spec.material,
    image: defaultExhibit.image,
    copy: spec.description,
    images: allImages.length ? allImages : [defaultExhibit.image],
  };

  return {
    id: spec.id,
    indexLabel: String(idx + 1).padStart(2, '0'),
    title: spec.title,
    subtitle: spec.subtitle,
    description: spec.description,
    material: spec.material,
    application: spec.application,
    defaultImage: defaultExhibit.image,
    defaultExhibitId: defaultExhibit.id,
    workCount: matchedExhibits.length,
    collectionExhibit,
  };
});

export function getObjectsCategoryIndex(id: ObjectsCategoryId): number {
  const idx = OBJECTS_CATEGORIES.findIndex((cat) => cat.id === id);
  return idx >= 0 ? idx : 0;
}
