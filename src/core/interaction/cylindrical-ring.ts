import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export type CylindricalRingOptions = {
  baseCardWidth?: number;
  baseRadius?: number;
  baseDepthZ?: number;
};

/**
 * Arranges N cells around a Y-axis CSS 3D cylinder matching ethanwong.photography/editorials.
 * Scales radius and depth offset proportionally to the rendered card width.
 */
export function layoutCylindricalRing(
  carouselEl: HTMLElement,
  cells: HTMLElement[],
  options: CylindricalRingOptions = {}
): number {
  const baseCardWidth = options.baseCardWidth ?? 350;
  const baseRadius = options.baseRadius ?? 650;
  const baseDepthZ = options.baseDepthZ ?? -550;

  const firstWidth = cells[0]?.offsetWidth || baseCardWidth;
  const scale = firstWidth / baseCardWidth;
  const radius = baseRadius * scale;
  const stepDeg = cells.length > 0 ? 360 / cells.length : 0;

  cells.forEach((cell, idx) => {
    cell.style.transform = `rotateY(${idx * stepDeg}deg) translateZ(${radius.toFixed(2)}px)`;
  });

  gsap.set(carouselEl, { z: baseDepthZ * scale });
  return scale;
}

export type SceneScrollBindings = {
  sceneEl: HTMLElement;
  carouselEl: HTMLElement;
  cardEls: HTMLElement[];
  titleEl: HTMLElement | null;
  kickerEl: HTMLElement | null;
  charEls: HTMLElement[];
};

/**
 * Binds continuous scrubbed 3D cylinder rotation, tilt, card counter-tilt,
 * subtle depth scrim, vertical title parallax, and staggered character snap-in.
 */
export function bindCylindricalSceneMotion(bindings: SceneScrollBindings): gsap.Context {
  const { sceneEl, carouselEl, cardEls, titleEl, kickerEl, charEls } = bindings;

  return gsap.context(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: {
        trigger: sceneEl,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    });

    tl.fromTo(carouselEl, { rotationY: 0 }, { rotationY: -180 }, 0)
      .fromTo(
        carouselEl,
        { rotationZ: 3, rotationX: 3 },
        { rotationZ: -3, rotationX: -3 },
        0
      )
      .fromTo(cardEls, { rotationZ: 10 }, { rotationZ: -10, ease: 'none' }, 0);

    // Subtle veil fade instead of heavy CSS brightness(250%) filter to keep 60fps on light canvas
    const veils = cardEls
      .map((card) => card.querySelector<HTMLElement>('[data-ring-veil]'))
      .filter((el): el is HTMLElement => Boolean(el));
    if (veils.length > 0) {
      tl.fromTo(veils, { opacity: 0.22 }, { opacity: 0.0, ease: 'power2.out' }, 0);
    }

    if (titleEl) {
      gsap.fromTo(
        titleEl,
        { y: '7vh' },
        {
          y: '-7vh',
          ease: 'none',
          scrollTrigger: {
            trigger: sceneEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }

    if (charEls.length > 0) {
      gsap.fromTo(
        charEls,
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 0.04,
          ease: 'none',
          stagger: { each: 0.042, from: 'start' },
          scrollTrigger: {
            trigger: sceneEl,
            start: 'top 62%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }

    if (kickerEl) {
      gsap.fromTo(
        kickerEl,
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sceneEl,
            start: 'top 62%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }
  }, sceneEl);
}

export function refreshCylindricalScrollTriggers(): void {
  ScrollTrigger.refresh();
}
