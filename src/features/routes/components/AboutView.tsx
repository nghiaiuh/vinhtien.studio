'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { useI18n } from '@/core/i18n/I18nProvider';
import { useReducedMotion } from '@/core/interaction/useReducedMotion';

export default function AboutView() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reduceMotion = useReducedMotion();
  const { t } = useI18n();
  const [storyOpen, setStoryOpen] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setReady(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const lenis = new Lenis({
      autoRaf: false,
      smoothWheel: true,
      lerp: 0.1,
      wheelMultiplier: 0.95,
    });
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [reduceMotion]);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-about-reveal]'));
    if (reduceMotion) {
      targets.forEach((el) => el.classList.add('is-inview'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.16, rootMargin: '0px 0px -6% 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [reduceMotion]);

  return (
    <section
      ref={sectionRef}
      className={`route-about route-about--editorial${ready ? ' is-ready' : ''}`}
    >
      <div className="route-about__sticky">
        <div
          className="route-about__story-group"
          data-state={storyOpen ? 'open' : 'closed'}
        >
          <button
            type="button"
            className="route-about__story-head"
            aria-expanded={storyOpen}
            onClick={() => setStoryOpen((prev) => !prev)}
          >
            <span>{t.about.storyHeading}</span>
            <span className="route-about__brackets" aria-hidden="true">
              <span className="route-about__bracket-left">[ </span>
              <span className="route-about__bracket-sign">{storyOpen ? '-' : '+'}</span>
              <span className="route-about__bracket-right"> ]</span>
            </span>
          </button>

          <div className="route-about__story-collapse">
            <div className="route-about__story-collapse-inner">
              <div className="route-about__story-body">
                {t.about.paragraphs.map((paragraph, lineIdx) => (
                  <p
                    key={lineIdx}
                    className="about-reveal-lines"
                    data-about-reveal=""
                    style={{ '--line': lineIdx } as CSSProperties}
                  >
                    <span className="about-reveal-lines__mask">
                      <span className="about-reveal-lines__text">{paragraph}</span>
                    </span>
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="route-about__artist">
          <span>{t.about.artistLabel}</span>
          <strong
            className="about-reveal-block"
            data-about-reveal=""
            style={{ '--i': 0 } as CSSProperties}
          >
            {t.about.artistName}
          </strong>
        </div>
      </div>

      <div className="route-about__rail">
        {t.about.chapters.map((chapter, chapterIndex) => (
          <figure key={chapter.id} id={`about-chapter-${chapter.id}`} className="route-about__item">
            <div
              className="about-reveal-media"
              data-about-reveal=""
              style={
                {
                  '--media-delay': chapterIndex === 0 ? '0ms' : '60ms',
                } as CSSProperties
              }
            >
              <img src={chapter.image} alt={chapter.alt} />
              <span className="about-reveal-media__ink" aria-hidden="true" />
              <span className="about-reveal-media__paper" aria-hidden="true" />
            </div>
            <dl className="route-about__meta">
              {chapter.fields.map((field, fieldIndex) => (
                <div
                  key={`${chapter.id}-${fieldIndex}`}
                  className={field.wide ? 'route-about__meta-wide' : undefined}
                >
                  <dt>{field.label}</dt>
                  <dd>
                    <span
                      className="about-reveal-block"
                      data-about-reveal=""
                      style={{ '--i': fieldIndex } as CSSProperties}
                    >
                      {field.value}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </figure>
        ))}
      </div>
    </section>
  );
}
