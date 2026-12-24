export type Locale = 'vi' | 'en';

export const DEFAULT_LOCALE: Locale = 'vi';
export const LOCALES: readonly Locale[] = ['vi', 'en'] as const;
export const LOCALE_STORAGE_KEY = 'vt-locale';

export type ObjectsCategoryKey =
  | 'tuong-thu'
  | 'phu-dieu-kien-truc'
  | 'da-trang-tri'
  | 'canh-quan-san-vuon';

export type AboutChapterMessage = {
  id: string;
  image: string;
  alt: string;
  fields: Array<{ label: string; value: string; wide?: boolean }>;
};

export type ObjectsCategoryMessage = {
  title: string;
  subtitle: string;
  description: string;
  material: string;
  application: string;
  subcategories: Record<string, { label: string; tag: string }>;
};

export type Messages = {
  meta: {
    siteTitle: string;
    siteDescription: string;
    routeSuffix: string;
    pageTitles: Record<string, string>;
  };
  nav: {
    ariaMain: string;
    ariaMobile: string;
    brandAria: string;
    menuOpen: string;
    menuClose: string;
    home: string;
    objects: string;
    projects: string;
    about: string;
    contact: string;
    legal: string;
    langSwitchAria: string;
  };
  footer: {
    copyright: string;
    legal: string;
    madeBy: string;
    city: string;
  };
  home: {
    galleryAria: string;
    openImageAria: (title: string) => string;
  };
  exhibitTitles: Record<string, string>;
  objects: {
    infoAria: string;
    showcaseAria: string;
    galleryAria: (title: string) => string;
    subcatAria: (title: string) => string;
    collectionCountAria: (count: number) => string;
    exploreCursor: string;
    closeGalleryAria: string;
    worksSuffix: string;
    workCount: (count: number) => string;
    labels: {
      info: string;
      category: string;
      material: string;
      count: string;
      application: string;
    };
    categories: Record<ObjectsCategoryKey, ObjectsCategoryMessage>;
  };
  filmstrip: {
    dialogAria: (title: string) => string;
    regionAria: string;
    studioName: string;
    pauseAuto: string;
    resumeAuto: string;
    close: string;
    closeAria: string;
    shrinkAria: string;
    referenceNotice: string;
    referenceCategory: string;
    zoomInAria: (title: string) => string;
    zoomOutAria: (title: string) => string;
    labels: {
      info: string;
      category: string;
      material: string;
      year: string;
    };
  };
  about: {
    storyHeading: string;
    artistLabel: string;
    artistName: string;
    paragraphs: string[];
    chapters: AboutChapterMessage[];
  };
  projects: {
    timelineAria: string;
    scopeLabel: string;
    scrollHint: string;
    backToTop: string;
    close: string;
    closeAria: string;
    openPreviewAria: (title: string) => string;
    frameLabel: (index: number) => string;
    items: Record<
      'son-tien' | 'vuon-xoai' | 'dai-nam',
      { title: string; meta: string; scope: string }
    >;
  };
  forms: {
    kicker: (section: 'contact' | 'careers') => string;
    heading: Record<'contact' | 'careers', string>;
    name: string;
    email: string;
    focusLabel: Record<'contact' | 'careers', string>;
    focusPlaceholder: Record<'contact' | 'careers', string>;
    portfolio: string;
    message: string;
    submit: string;
    previewNotice: string;
    contactReasons: string[];
    careerFocuses: string[];
  };
  legal: {
    kicker: string;
    heading: string;
    body: string;
    backHome: string;
  };
  notFound: {
    heading: string;
    backHome: string;
  };
};
