import { dimensionsForImage, exhibits, type Exhibit } from '@/foundation/works-data';
import type { CarouselInputSlide } from '@/core/interaction/carousel-motion';

export function buildFilmstripSlides(exhibit: Exhibit): CarouselInputSlide[] {
  const seen = new Set<string>();
  const slides: CarouselInputSlide[] = [];

  const pushSlide = (src: string, item: Exhibit, idPrefix: string) => {
    if (seen.has(src)) return;
    seen.add(src);
    const [w, h] = dimensionsForImage(src);
    slides.push({
      id: `${idPrefix}-${slides.length}`,
      src,
      aspect: w / Math.max(h, 1),
      title: item.referenceImages?.includes(src) ? `${item.title} · Ảnh tham khảo` : item.title,
      subtitle: item.referenceImages?.includes(src) ? 'Ảnh do người dùng cung cấp' : item.place,
      exhibitId: item.id,
      sourceIndex: slides.length,
    });
  };

  for (const src of exhibit.images) {
    pushSlide(src, exhibit, exhibit.id);
  }

  // Enrich single-image studies with curated companion works from the same discipline
  // so the TV filmstrip carries a continuous multi-frame rhythm.
  if (slides.length < 3) {
    const companions = exhibits.filter(
      (candidate) => candidate.id !== exhibit.id && candidate.group === exhibit.group
    );
    for (const mate of companions) {
      pushSlide(mate.image, mate, mate.id);
      if (slides.length >= 6) break;
    }
  }

  return slides;
}

