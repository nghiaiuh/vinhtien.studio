import type { ObjectsCategoryId } from '@/core/interaction/objects-entry-bridge';
import { exhibits, type Exhibit } from '@/foundation/works-data';

export type ObjectsSubcategory = {
  id: string;
  label: string;
  tag: string;
  images: string[];
};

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
  subcategories: ObjectsSubcategory[];
  allImages: string[];
};

type RawSubcategorySpec = {
  id: string;
  label: string;
  tag: string;
  exhibitIds: string[];
  images?: string[];
};

type RawCategorySpec = {
  id: ObjectsCategoryId;
  title: string;
  subtitle: string;
  description: string;
  material: string;
  application: string;
  defaultExhibitId: string;
  defaultImageOverride?: string;
  exhibitIds: string[];
  subcategories: RawSubcategorySpec[];
};

const RAW_CATEGORIES: RawCategorySpec[] = [
  {
    id: 'tuong-thu',
    title: 'Tượng thú',
    subtitle: 'Tác phẩm điêu khắc',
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
    subcategories: [
      {
        id: 'xi-mang',
        label: 'Xi măng',
        tag: 'Thủ công',
        exhibitIds: [
          'tuong-soi',
          'tuong-ngua',
          'tuong-ha-ma',
          'tuong-rong',
          'tuong-ga',
          'tuong-kangaroo',
        ],
      },
      {
        id: 'composite',
        label: 'Composite',
        tag: 'Nhựa nhẹ',
        exhibitIds: [
          'tuong-thu-composite',
          'tuong-te-giac',
          'tuong-co-san-vuon',
          'tuong-trau-muc-dong',
        ],
      },
      {
        id: 'tham-khao',
        label: 'Tham khảo',
        tag: 'Minh họa',
        exhibitIds: ['huou-trong-vuon-tham-khao', 'tham-khao-tuong-huou-san-vuon'],
      },
    ],
  },
  {
    id: 'phu-dieu-kien-truc',
    title: 'Phù điêu kiến trúc',
    subtitle: 'Tranh tường',
    description:
      'Phù điêu tường, đầu cột và phào chỉ kiến trúc được chạm đắp tỷ mỉ theo đường nét cổ điển lẫn đương đại, tạo chiều sâu ánh sáng cho mặt dựng công trình.',
    material: 'Xi măng đúc & chạm khắc thủ công',
    application: 'Mặt tiền biệt thự, tường rào & đại sảnh',
    defaultExhibitId: 'phu-dieu-kien-truc',
    exhibitIds: ['phu-dieu-kien-truc', 'tham-khao-phu-dieu-da'],
    subcategories: [
      {
        id: 'phu-dieu',
        label: 'Phù điêu',
        tag: 'Chạm đắp',
        exhibitIds: ['phu-dieu-kien-truc'],
        images: [
          '/images/projects/phu-dieu/03.webp',
          '/images/projects/phu-dieu/06.webp',
        ],
      },
      {
        id: 'dau-cot',
        label: 'Đầu cột',
        tag: 'Kiến trúc',
        exhibitIds: ['phu-dieu-kien-truc'],
        images: [
          '/images/projects/phu-dieu/01.webp',
          '/images/projects/phu-dieu/04.webp',
          '/images/projects/phu-dieu/07.webp',
        ],
      },
      {
        id: 'tranh-tuong',
        label: 'Tranh tường',
        tag: 'Đắp nổi',
        exhibitIds: ['phu-dieu-kien-truc'],
        images: [
          '/images/projects/phu-dieu/02.webp',
          '/images/projects/phu-dieu/05.webp',
        ],
      },
      {
        id: 'tham-khao',
        label: 'Tham khảo',
        tag: 'Minh họa',
        exhibitIds: ['tham-khao-phu-dieu-da'],
      },
    ],
  },
  {
    id: 'da-trang-tri',
    title: 'Đá cảnh quan',
    subtitle: 'Chế tác giả đá',
    description:
      'Đá tự nhiên tuyển chọn và kỹ thuật tạo vân giả đá nghệ thuật cho lối đi, áng nước và tiểu cảnh, tôn lên chất liệu nguyên bản mộc mạc và trường tồn.',
    material: 'Đá tự nhiên Phú Sơn & giả đá nghệ thuật',
    application: 'Lối đi, áng nước & điểm nhấn ngoại thất',
    defaultExhibitId: 'da-tu-nhien-phu-son',
    defaultImageOverride: '/images/projects/hon-non-bo/da-trang-tri.webp',
    exhibitIds: [
      'da-tu-nhien-phu-son',
      'tham-khao-ang-nuoc-da-bazan',
    ],
    subcategories: [
      {
        id: 'da-co-thach',
        label: 'Đá cổ thạch',
        tag: 'Tự nhiên',
        exhibitIds: [],
      },
      {
        id: 'da-tai-meo',
        label: 'Đá tai mèo',
        tag: 'Tự nhiên',
        exhibitIds: [],
      },
      {
        id: 'da-tuyet-son',
        label: 'Đá tuyết sơn',
        tag: 'Tự nhiên',
        exhibitIds: [],
      },
      {
        id: 'da-cuoi',
        label: 'Đá cuội',
        tag: 'Tự nhiên',
        exhibitIds: [],
      },
      {
        id: 'tham-khao',
        label: 'Tham khảo',
        tag: 'Minh họa',
        exhibitIds: ['tham-khao-ang-nuoc-da-bazan'],
      },
    ],
  },
  {
    id: 'canh-quan-san-vuon',
    title: 'Non bộ & tiểu cảnh',
    subtitle: 'Thiết kế sân vườn',
    description:
      'Tổ hợp hồ cá Koi, thác nước phân tầng và quần thể non bộ kết nối hài hòa giữa đá, cây xanh và kiến trúc sống, mang nhịp điệu thiên nhiên vào từng khoảng sân.',
    material: 'Đá tự nhiên, tiểu cảnh & hệ lọc Koi',
    application: 'Biệt thự sân vườn & không gian nghỉ dưỡng',
    defaultExhibitId: 'ho-ca-koi-viet-sing',
    exhibitIds: [
      'ho-ca-koi-viet-sing',
      'hon-non-bo-hon-3',
      'hon-non-bo-hon-4',
      'hon-gia-da',
      'hon-gia-da-ha-noi',
      'tham-khao-san-vuon-non-bo',
      'tham-khao-ho-koi-biet-thu',
    ],
    subcategories: [
      {
        id: 'ho-ca-koi',
        label: 'Hồ cá Koi',
        tag: 'Mặt nước',
        exhibitIds: ['ho-ca-koi-viet-sing', 'tham-khao-ho-koi-biet-thu'],
      },
      {
        id: 'hon-non-bo',
        label: 'Hòn non bộ',
        tag: 'Tiểu cảnh',
        exhibitIds: ['hon-non-bo-hon-3', 'hon-non-bo-hon-4', 'tham-khao-san-vuon-non-bo'],
      },
      {
        id: 'hon-gia-da',
        label: 'Hòn giả đá',
        tag: 'Cảnh quan',
        exhibitIds: ['hon-gia-da', 'hon-gia-da-ha-noi'],
      },
    ],
  },
];

const exhibitById = new Map<string, Exhibit>(exhibits.map((e) => [e.id, e]));

function collectUniqueImages(exhibitIds: string[], leadingImage?: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const push = (src: string | undefined) => {
    if (src && !seen.has(src)) {
      seen.add(src);
      result.push(src);
    }
  };
  if (leadingImage) push(leadingImage);
  for (const id of exhibitIds) {
    const ex = exhibitById.get(id);
    if (!ex) continue;
    push(ex.image);
    for (const src of ex.images) {
      push(src);
    }
  }
  return result;
}

export const OBJECTS_CATEGORIES: ObjectsCategoryEntry[] = RAW_CATEGORIES.map((spec, idx) => {
  const matchedExhibits = spec.exhibitIds
    .map((id) => exhibitById.get(id))
    .filter((item): item is Exhibit => Boolean(item));

  const defaultExhibit =
    exhibitById.get(spec.defaultExhibitId) ?? matchedExhibits[0] ?? exhibits[0];
  const defaultImage = spec.defaultImageOverride ?? defaultExhibit.image;
  const allImages = collectUniqueImages(spec.exhibitIds, spec.defaultImageOverride);

  const subcategories: ObjectsSubcategory[] = [
    {
      id: 'all',
      label: 'Tất cả',
      tag: 'Tổng hợp',
      images: allImages,
    },
    ...spec.subcategories.map((sub) => ({
      id: sub.id,
      label: sub.label,
      tag: sub.tag,
      images: sub.images ?? collectUniqueImages(sub.exhibitIds),
    })),
  ];

  return {
    id: spec.id,
    indexLabel: String(idx + 1).padStart(2, '0'),
    title: spec.title,
    subtitle: spec.subtitle,
    description: spec.description,
    material: spec.material,
    application: spec.application,
    defaultImage,
    defaultExhibitId: defaultExhibit.id,
    workCount: matchedExhibits.length,
    subcategories,
    allImages,
  };
});

export function getObjectsCategoryIndex(id: ObjectsCategoryId): number {
  const idx = OBJECTS_CATEGORIES.findIndex((cat) => cat.id === id);
  return idx >= 0 ? idx : 0;
}
