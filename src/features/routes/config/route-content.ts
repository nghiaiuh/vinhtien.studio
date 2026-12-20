export const pageLabels: Record<string, string> = {
  about: 'about',
  objects: 'objects',
  projects: 'projects',
  contact: 'contact',
  careers: 'careers',
  legal: 'Legal & Privacy',
};

export const aboutChapters = [
  {
    id: 'nghe-nhan-ghi-nhan',
    image: '/images/about/01.webp',
    alt: 'Nghệ nhân Vĩnh Tiến nhận bằng khen năm 2017',
    fields: [
      { label: 'Nghệ nhân', value: 'Vĩnh Tiến', wide: true },
      { label: 'Ghi nhận', value: 'Bằng khen UBND tỉnh Đồng Nai' },
      { label: 'Năm', value: '2017' },
      {
        label: 'Dấu ấn',
        value: 'Sáng tạo sản phẩm công nghiệp nông thôn tiêu biểu',
        wide: true,
      },
    ],
  },
  {
    id: 'hanh-trinh-nghe',
    image: '/images/about/02.webp',
    alt: 'Nghệ nhân tại xưởng điêu khắc Vĩnh Tiến',
    fields: [
      { label: 'Xưởng nghề', value: 'Đồng Nai', wide: true },
      { label: 'Tuổi nghề', value: 'Hơn 25 năm gắn bó tạo hình' },
      { label: 'Thứ tự', value: '02 / 02' },
      {
        label: 'Tinh thần',
        value: 'Bền bỉ giữ kỹ thuật điêu khắc thủ công qua nhiều thế hệ',
        wide: true,
      },
    ],
  },
];

export const contactReasons = [
  'Kiến tạo cảnh quan',
  'Điêu khắc nghệ thuật',
  'Thiết kế ý niệm (Concept)',
  'Tiểu cảnh & Không gian sống',
  'Vật phẩm & Phù điêu đá',
  'Trao đổi hợp tác khác',
];

export const careerFocuses = [
  'Điêu khắc & Tạo hình',
  'Kiến trúc Cảnh quan',
  'Thiết kế Ý niệm',
  'Chế tác Vật liệu',
  'Trình diễn & Số hóa',
  'Ứng tuyển tự do',
];
