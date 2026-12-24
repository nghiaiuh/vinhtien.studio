export type ProjectRingId = 'son-tien' | 'vuon-xoai' | 'dai-nam';

export type ProjectRingEntry = {
  id: ProjectRingId;
  indexLabel: string;
  year: string;
  coords: string;
  radius: number;
  images: string[];
};

export const PROJECTS_RING_LIST: ProjectRingEntry[] = [
  {
    id: 'son-tien',
    indexLabel: '01 / 03',
    year: '2022',
    coords: '10°54′N 106°53′E',
    radius: 650,
    images: [
      '/images/projects/khu-du-lich/son-tien/01.webp',
      '/images/projects/khu-du-lich/son-tien/02.webp',
      '/images/projects/khu-du-lich/son-tien/03.webp',
      '/images/projects/khu-du-lich/son-tien/04.webp',
      '/images/projects/khu-du-lich/son-tien/02.webp',
      '/images/projects/khu-du-lich/son-tien/05.webp',
    ],
  },
  {
    id: 'vuon-xoai',
    indexLabel: '02 / 03',
    year: '2016',
    coords: '10°53′N 106°54′E',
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
    year: '2010',
    coords: '11°02′N 106°37′E',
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
