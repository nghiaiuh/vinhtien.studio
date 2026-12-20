/**
 * HOME IMAGE BOXES — all editable boxes live in homeBoxes below.
 * Set area to 'gallery'; every id must be unique. For each box,
 * scene is a non-negative number (0 is the initial visible scene): boxes with
 * the same number share a scene, scenes are ordered numerically and empty
 * numbers are skipped. Every box uses desktop / tablet / mobile frames;
 * mobile: null hides a box on screens 620px and below.
 * scale multiplies the box size. You can specify `size` (height on desktop/tablet,
 * width on mobile) OR independent `width` and `height` percentages (e.g. `width: '16%', height: '30.6%'`).
 * Image IDs come from works-data.ts.
 */

export type GalleryFrame = {
  anchor: 'left' | 'right';
  x: string;
  y: string;
  size?: string;
  width?: string;
  height?: string;
  scale?: number;
};

export type GalleryBox = {
  area: 'gallery';
  scene: number;
  id: string;
  exhibitId: string;
  imageIndex?: number;
  preserveAspect?: boolean;
  aspect?: string;
  desktop: GalleryFrame;
  tablet: GalleryFrame;
  mobile: GalleryFrame | null;
};

export const homeBoxes: GalleryBox[] = [
  { area: 'gallery', scene: 0, id: 'slot-00-koi-courtyard', exhibitId: 'ho-ca-koi-viet-sing', imageIndex: 0,
    desktop: { anchor: 'left', x: '45.0%', y: '-25.0%', width: '15.8%', height: '45.8%' },
    tablet: { anchor: 'left', x: '38.0%', y: '-14.0%', width: '16.7%', height: '22.2%' },
    mobile: { anchor: 'left', x: '40.0%', y: '6.7%', width: '31.5%', height: '25.9%' } },
  { area: 'gallery', scene: 0, id: 'slot-01-combo-bao', exhibitId: 'tham-khao-san-vuon-non-bo',
    desktop: { anchor: 'left', x: '75.6%', y: '-6.0%', width: '22.2%', height: '44.6%' },
    tablet: { anchor: 'left', x: '66.6%', y: '-10.0%', width: '30.4%', height: '27.3%' },
    mobile: { anchor: 'left', x: '4.0%', y: '24.8%', width: '31.5%', height: '17.4%' } },
  { area: 'gallery', scene: 0, id: 'slot-02-deer-hero', exhibitId: 'huou-trong-vuon-tham-khao',
    desktop: { anchor: 'left', x: '20.6%', y: '26.0%', width: '22.0%', height: '56.3%' },
    tablet: { anchor: 'left', x: '20.6%', y: '22.0%', width: '34.2%', height: '30.7%' },
    mobile: { anchor: 'left', x: '62.0%', y: '30.5%', width: '32.0%', height: '17.7%' } },
  { area: 'gallery', scene: 0, id: 'slot-03-ionic-cap', exhibitId: 'phu-dieu-kien-truc', imageIndex: 6,
    desktop: { anchor: 'left', x: '63.3%', y: '18.0%', width: '10.0%', height: '28.0%' },
    tablet: { anchor: 'left', x: '63.3%', y: '18.0%', width: '15.4%', height: '15.6%' },
    mobile: { anchor: 'left', x: '64.0%', y: '64.0%', width: '30.0%', height: '18.7%' } },
  { area: 'gallery', scene: 0, id: 'slot-04-corinthian', exhibitId: 'phu-dieu-kien-truc', imageIndex: 0,
    desktop: { anchor: 'left', x: '69.4%', y: '60.0%', width: '22.2%', height: '70.8%' },
    tablet: { anchor: 'left', x: '62.9%', y: '54.0%', width: '34.1%', height: '34.4%' },
    mobile: { anchor: 'left', x: '4.0%', y: '58.0%', width: '28.0%', height: '17.4%' } },
  { area: 'gallery', scene: 0, id: 'slot-05-ship-relief', exhibitId: 'phu-dieu-kien-truc', imageIndex: 1,
    desktop: { anchor: 'left', x: '2.2%', y: '75.0%', width: '16.1%', height: '50.6%' },
    tablet: { anchor: 'left', x: '2.2%', y: '62.0%', width: '24.8%', height: '27.8%' },
    mobile: { anchor: 'left', x: '36.0%', y: '54.0%', width: '24.0%', height: '16.6%' } },
    
  { area: 'gallery', scene: 1, id: 'slot-06-hanoi-bonsai', exhibitId: 'hon-gia-da-ha-noi', imageIndex: 3,
    desktop: { anchor: 'left', x: '26.7%', y: '9.3%', width: '10.0%', height: '30.6%' },
    tablet: { anchor: 'left', x: '28.0%', y: '15.0%', width: '15.4%', height: '15.6%' },
    mobile: { anchor: 'left', x: '34.0%', y: '20.0%', width: '30.0%', height: '18.7%' } },
  { area: 'gallery', scene: 1, id: 'slot-07-rhino', exhibitId: 'tuong-te-giac', imageIndex: 0,
    desktop: { anchor: 'left', x: '40.1%', y: '46.8%', width: '35.3%', height: '40%' },
    tablet: { anchor: 'left', x: '51.1%', y: '18.6%', width: '35.0%', height: '17.5%' },
    mobile: { anchor: 'left', x: '4.0%', y: '51.1%', width: '42.0%', height: '12.9%' } },
  { area: 'gallery', scene: 1, id: 'slot-08-ill-rockery', exhibitId: 'tuong-thu-composite', imageIndex: 2,
    desktop: { anchor: 'left', x: '14.4%', y: '75.2%', width: '22.2%', height: '60.8%' },
    tablet: { anchor: 'left', x: '14.4%', y: '43.4%', width: '34.1%', height: '34.4%' },
    mobile: { anchor: 'left', x: '52.0%', y: '43.9%', width: '31.5%', height: '19.6%' } },
    
  { area: 'gallery', scene: 2, id: 'slot-09-horses-rel', exhibitId: 'phu-dieu-kien-truc', imageIndex: 4,
    desktop: { anchor: 'left', x: '70.4%', y: '3.1%', width: '16.1%', height: '45.8%' },
    tablet: { anchor: 'left', x: '69.4%', y: '30.3%', width: '24.8%', height: '22.2%' },
    mobile: { anchor: 'left', x: '4.0%', y: '40.0%', width: '34.0%', height: '18.8%' } },
  { area: 'gallery', scene: 2, id: 'slot-10-zen-koi', exhibitId: 'tuong-soi', imageIndex: 0,
    desktop: { anchor: 'left', x: '32.8%', y: '44.9%', width: '34.4%', height: '40.3%' },
    tablet: { anchor: 'left', x: '32.8%', y: '3.4%', width: '42.5%', height: '19.3%' },
    mobile: { anchor: 'left', x: '40.0%', y: '-1.2%', width: '52.5%', height: '14.7%' } },
    
  { area: 'gallery', scene: 2, id: 'slot-11-koi-vs-1', exhibitId: 'ho-ca-koi-viet-sing', imageIndex: 0,
    desktop: { anchor: 'left', x: '8.3%', y: '77.1%', width: '10.5%', height: '29.6%' },
    tablet: { anchor: 'left', x: '8.3%', y: '36.6%', width: '15.4%', height: '15.6%' },
    mobile: { anchor: 'left', x: '16.0%', y: '52.2%', width: '22.0%', height: '13.7%' } },
  { area: 'gallery', scene: 3, id: 'slot-12-ill-relief', exhibitId: 'tham-khao-phu-dieu-da',
    desktop: { anchor: 'left', x: '63.3%', y: '3.2%', width: '22.2%', height: '62.8%' },
    tablet: { anchor: 'left', x: '62.9%', y: '59.3%', width: '34.1%', height: '34.4%' },
    mobile: { anchor: 'left', x: '54.0%', y: '58.5%', width: '42.0%', height: '26.1%' } },
  { area: 'gallery', scene: 3, id: 'slot-13-ill-deer', exhibitId: 'tham-khao-tuong-huou-san-vuon',
    desktop: { anchor: 'left', x: '18.6%', y: '35.9%', width: '28.3%', height: '72.3%' },
    tablet: { anchor: 'left', x: '20.6%', y: '90.3%', width: '38.7%', height: '34.8%' },
    mobile: { anchor: 'left', x: '4.0%', y: '88.3%', width: '31.5%', height: '17.4%' } },
  { area: 'gallery', scene: 3, id: 'slot-14-hon-gia-da', exhibitId: 'hon-gia-da', imageIndex: 0,
  desktop: { anchor: 'left', x: '49.1%', y: '79%', width: '10.0%', height: '29.2%' },
  tablet: { anchor: 'left', x: '51.1%', y: '27.6%', width: '15.4%', height: '15.6%' },
  mobile: { anchor: 'left', x: '52.0%', y: '21.4%', width: '31.5%', height: '19.6%' } },
 
  { area: 'gallery', scene: 4, id: 'slot-16-white-horse', exhibitId: 'tuong-ngua',
    desktop: { anchor: 'left', x: '2.2%', y: '39.4%', width: '22.2%', height: '60.8%' },
    tablet: { anchor: 'left', x: '2.2%', y: '83.4%', width: '34.1%', height: '34.4%' },
    mobile: { anchor: 'left', x: '40.0%', y: '87.6%', width: '42.0%', height: '26.1%' } },
  { area: 'gallery', scene: 4, id: 'slot-18-phu-son-1', exhibitId: 'da-tu-nhien-phu-son', imageIndex: 0,
    desktop: { anchor: 'left', x: '73.4%', y: '4.5%', width: '18.0%', height: '48.6%' },
    tablet: { anchor: 'left', x: '69.4%', y: '49.7%', width: '15.4%', height: '15.6%' },
    mobile: { anchor: 'left', x: '16.0%', y: '55.9%', width: '42.0%', height: '26.1%' } },
  
  { area: 'gallery', scene: 4, id: 'slot-17-hippo', exhibitId: 'tuong-ha-ma', imageIndex: 0,
    desktop: { anchor: 'left', x: '38.9%', y: '84.0%', width: '23.2%', height: '31.8%' },
    tablet: { anchor: 'left', x: '38.9%', y: '20.7%', width: '27.5%', height: '13.8%' },
    mobile: { anchor: 'left', x: '64.5%', y: '20.7%', width: '31.5%', height: '9.7%' } },

  { area: 'gallery', scene: 5, id: 'slot-21-sunlit-capital', exhibitId: 'phu-dieu-kien-truc', imageIndex: 6,
    desktop: { anchor: 'left', x: '70.7%', y: '16.4%', width: '11.1%', height: '33.6%' },
    tablet: { anchor: 'left', x: '81.6%', y: '59.3%', width: '15.6%', height: '15.6%' },
    mobile: { anchor: 'left', x: '40.0%', y: '71.7%', width: '42.0%', height: '25.9%' } },
  { area: 'gallery', scene: 5, id: 'slot-22-heron-co', exhibitId: 'tuong-co-san-vuon', imageIndex: 0,
    desktop: { anchor: 'left', x: '12.7%', y: '49.3%', width: '18.2%', height: '55.8%' },
    tablet: { anchor: 'left', x: '26.7%', y: '94.5%', width: '34.1%', height: '34.4%' },
    mobile: { anchor: 'left', x: '4.0%', y: '119.4%', width: '52.5%', height: '32.6%' } },

  { area: 'gallery', scene: 6, id: 'slot-24-cheetah', exhibitId: 'tuong-thu-composite', imageIndex: 0,
    desktop: { anchor: 'left', x: '44.0%', y: '1.2%', width: '27.8%', height: '67.0%' },
    tablet: { anchor: 'left', x: '14.0%', y: '46.0%', width: '27.0%', height: '27.0%' },
    mobile: { anchor: 'left', x: '8.0%', y: '46.0%', width: '36.0%', height: '22.2%' } },
  { area: 'gallery', scene: 6, id: 'slot-21b-sunlit-capital', exhibitId: 'phu-dieu-kien-truc', imageIndex: 6,
    desktop: { anchor: 'left', x: '80%', y: '38.6%', width: '10.1%', height: '30.6%' },
    tablet: { anchor: 'left', x: '81.6%', y: '59.3%', width: '15.6%', height: '15.6%' },
    mobile: { anchor: 'left', x: '40.0%', y: '71.7%', width: '42.0%', height: '25.9%' } },

  { area: 'gallery', scene: 6, id: 'slot-25-hon-4-garden', exhibitId: 'hon-non-bo-hon-4', imageIndex: 3,
    desktop: { anchor: 'left', x: '27.0%', y: '79.7%', width: '23.6%', height: '65.0%' },
    tablet: { anchor: 'left', x: '12.0%', y: '18.0%', width: '26.3%', height: '35.0%' },
    mobile: { anchor: 'left', x: '54.0%', y: '16.0%', width: '38.0%', height: '31.2%' } },
  { area: 'gallery', scene: 7, id: 'slot-23-trau', exhibitId: 'tuong-trau-muc-dong', imageIndex: 0,
    desktop: { anchor: 'left', x: '59.2%', y: '26.5%', width: '22.2%', height: '28.8%' },
    tablet: { anchor: 'left', x: '57.2%', y: '10.0%', width: '27.5%', height: '13.8%' },
    mobile: { anchor: 'left', x: '64.0%', y: '20.0%', width: '31.5%', height: '9.7%' } },
];

// Derived data for the renderers; edit homeBoxes, not these values.
export const galleryScenes = [...new Set(homeBoxes.map((box) => box.scene))]
  .sort((a, b) => a - b)
  .map((scene) => homeBoxes.filter((box) => box.scene === scene));
export const activeGalleryScenes = galleryScenes.filter((scene) => scene[0]?.scene > 0);
export const gallerySceneCount = Math.max(1, galleryScenes.length);
