export type ProjectRingId = 'son-tien' | 'vuon-xoai' | 'dai-nam';

export type ProjectRingEntry = {
  id: ProjectRingId;
  indexLabel: string;
  radius: number;
  /** Always 6 balanced slots (60deg step) for a symmetrical 3D cylinder */
  images: string[];
};

export const PROJECTS_RING_LIST: ProjectRingEntry[] = [
  {
    id: 'son-tien',
    indexLabel: '01 / 03',
    radius: 650,
    images: [
      '/images/projects/khu-du-lich/son-tien/01.webp',
      '/images/projects/khu-du-lich/son-tien/02.webp',
      '/images/projects/khu-du-lich/son-tien/03.webp',
      '/images/projects/khu-du-lich/son-tien/04.webp',
      '/images/projects/khu-du-lich/son-tien/05.webp',
    ],
  },
  {
    id: 'vuon-xoai',
    indexLabel: '02 / 03',
    radius: 650,
    images: [
      '/images/projects/khu-du-lich/vuon-xoai/01.webp',
      '/images/projects/khu-du-lich/vuon-xoai/04.webp',
      '/images/projects/khu-du-lich/vuon-xoai/03.webp',
      '/images/projects/khu-du-lich/vuon-xoai/02.webp',
      '/images/projects/khu-du-lich/vuon-xoai/01.webp',
      '/images/projects/khu-du-lich/vuon-xoai/03.webp',
    ],
  },
  {
    id: 'dai-nam',
    indexLabel: '03 / 03',
    radius: 650,
    images: [
      '/images/projects/khu-du-lich/dai-nam/01.webp',
      '/images/projects/khu-du-lich/dai-nam/02.webp',
      '/images/projects/khu-du-lich/dai-nam/03.webp',
      '/images/projects/khu-du-lich/dai-nam/01.webp',
      '/images/projects/khu-du-lich/dai-nam/02.webp',
      '/images/projects/khu-du-lich/dai-nam/03.webp',
    ],
  },
];
