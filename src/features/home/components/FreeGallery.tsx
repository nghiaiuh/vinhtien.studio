'use client';

import type { CSSProperties } from 'react';
import { useI18n } from '@/core/i18n/I18nProvider';
import { dimensionsForImage, exhibits, type Exhibit } from '@/foundation/works-data';
import { galleryScenes, type GalleryFrame } from '@/features/home/config/gallery-layouts';

type FreeGalleryProps = {
  modalIsOpen?: boolean;
  onSelectExhibit?: (exhibit: Exhibit, imageSrc: string, origin: HTMLButtonElement) => void;
};

const frameVars = (prefix: string, frame: GalleryFrame) => {
  const widthBase = frame.width ?? (prefix === 'mobile' ? frame.size : undefined);
  const heightBase = frame.height ?? (prefix !== 'mobile' ? frame.size : undefined);
  return {
    [`--gallery-${prefix}-left`]: frame.anchor === 'left' ? frame.x : 'auto',
    [`--gallery-${prefix}-right`]: frame.anchor === 'right' ? frame.x : 'auto',
    [`--gallery-${prefix}-y`]: Number.parseFloat(frame.y) / 100,
    [`--gallery-${prefix}-width`]: widthBase ? `calc(${widthBase} * var(--gallery-${prefix}-scale, 1))` : 'auto',
    [`--gallery-${prefix}-height`]: heightBase ? `calc(${heightBase} * var(--gallery-${prefix}-scale, 1))` : 'auto',
    [`--gallery-${prefix}-scale`]: frame.scale ?? 1,
  };
};

export default function FreeGallery({
  modalIsOpen,
  onSelectExhibit,
}: FreeGalleryProps) {
  const { t } = useI18n();
  if (!galleryScenes.length) return null;

  return (
    <section
      className="free-gallery"
      id="collection"
      aria-label={t.home.galleryAria}
      aria-hidden={modalIsOpen ? true : undefined}
      inert={modalIsOpen ? true : undefined}
    >
      <span id="story" className="sr-only" />
      <span id="contact" className="sr-only" />
      {galleryScenes.map((scene, sceneIndex) =>
        scene.map((box) => {
          const item = exhibits.find((exhibit) => exhibit.id === box.exhibitId);
          if (!item) throw new Error(`Gallery box "${box.id}": unknown exhibit "${box.exhibitId}"`);
          const image = box.imageIndex === undefined ? item.image : item.images[box.imageIndex];
          if (!image) throw new Error(`Gallery box "${box.id}": image unavailable`);
          const [natW, natH] = dimensionsForImage(image);
          const [imgWidth, imgHeight] = box.preserveAspect ? [natW, natH] : [3, 4];
          const localizedTitle = t.exhibitTitles[item.id] ?? item.title;
          const position = {
            ...frameVars('desktop', box.desktop),
            ...frameVars('tablet', box.tablet),
            ...(box.mobile ? frameVars('mobile', box.mobile) : {}),
            '--gallery-mobile-display': box.mobile ? 'block' : 'none',
            '--init-y': `calc(${sceneIndex * 100}svh + ${box.desktop.y})`,
            ...(box.aspect
              ? { '--gallery-aspect': box.aspect }
              : box.preserveAspect
                ? { '--gallery-aspect': `${imgWidth} / ${imgHeight}` }
                : {}),
          } as CSSProperties;

          return (
            <button
              key={box.id}
              className={box.scene === 0 ? 'free-image opening-image' : 'free-image'}
              data-box-id={box.id}
              data-exhibit-id={item.id}
              data-loop-scene={sceneIndex}
              data-cursor-label={localizedTitle}
              data-diffusion-src={image}
              data-natural-w={natW}
              data-natural-h={natH}
              style={position}
              onClick={onSelectExhibit ? (event) => onSelectExhibit(item, image, event.currentTarget) : undefined}
              aria-label={t.home.openImageAria(localizedTitle)}
            >
              <span style={{ backgroundImage: `url("${image}")` }} />
            </button>
          );
        })
      )}
    </section>
  );
}
