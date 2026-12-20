/** Images within one viewport of the current gallery view, in DOM order. */
export function nearbyGalleryImages(root: HTMLElement): string[] {
  const height = window.innerHeight;
  const width = window.innerWidth;
  return [...root.querySelectorAll<HTMLElement>('.free-image[data-diffusion-src]')]
    .filter((card) => {
      const rect = card.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom >= -height &&
        rect.top <= height * 2 && rect.right >= 0 && rect.left <= width;
    })
    .map((card) => card.dataset.diffusionSrc!)
    .filter(Boolean);
}
