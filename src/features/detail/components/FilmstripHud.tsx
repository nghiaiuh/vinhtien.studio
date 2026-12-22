'use client';

import type { CSSProperties, RefObject } from 'react';
import { useI18n } from '@/core/i18n/I18nProvider';
import { DifferenceButton } from '@/core/interaction/DifferenceButton';
import type { Exhibit } from '@/foundation/works-data';

type FilmstripTopBarProps = {
  paused: boolean;
  focused: boolean;
  onTogglePaused: () => void;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  onRequestClose: () => void;
};

export function FilmstripTopBar({
  paused,
  focused,
  onTogglePaused,
  closeButtonRef,
  onRequestClose,
}: FilmstripTopBarProps) {
  const { t } = useI18n();
  const toggleLabel = paused ? t.filmstrip.resumeAuto : t.filmstrip.pauseAuto;

  return (
    <header className="filmstrip-hud-top">
      <div className="filmstrip-brand">
        <span className="filmstrip-brand__name">{t.filmstrip.studioName}</span>
      </div>

      <button
        type="button"
        className={`filmstrip-wave-toggle${paused ? ' is-paused' : ''}`}
        onClick={onTogglePaused}
        disabled={focused}
        aria-hidden={focused || undefined}
        tabIndex={focused ? -1 : undefined}
        aria-pressed={paused}
        aria-label={toggleLabel}
        title={toggleLabel}
      >
        <svg viewBox="0 0 36 16" width="32" height="14" aria-hidden="true">
          <path d="M2 8 Q 6.5 2, 11 8 T 20 8 T 29 8 T 34 8" />
        </svg>
      </button>

      <DifferenceButton
        ref={closeButtonRef}
        inverse={focused}
        keepSnapOnClick={focused}
        className="filmstrip-close"
        onClick={onRequestClose}
        aria-label={focused ? t.filmstrip.shrinkAria : t.filmstrip.closeAria}
      >
        {t.filmstrip.close}
      </DifferenceButton>
    </header>
  );
}

type FilmstripBottomHudProps = {
  exhibit: Exhibit;
  isReferenceSlide: boolean;
  shortCopy: string;
};

export function FilmstripBottomHud({
  exhibit,
  isReferenceSlide,
  shortCopy,
}: FilmstripBottomHudProps) {
  const { t } = useI18n();
  const showYear = !isReferenceSlide && /^\d{4}/.test(exhibit.year);

  return (
    <footer className="filmstrip-hud-bottom">
      <div className="filmstrip-title-block">
        <h2 className="filmstrip-title filmstrip-mask">
          <span className="filmstrip-mask__in" style={{ '--i': 0 } as CSSProperties}>
            {t.exhibitTitles[exhibit.id] ?? exhibit.title}
          </span>
        </h2>
      </div>

      <dl className="filmstrip-meta-table">
        <div className="filmstrip-meta-row">
          <dt className="filmstrip-meta-label filmstrip-mask">
            <span className="filmstrip-mask__in" style={{ '--i': 1 } as CSSProperties}>
              {t.filmstrip.labels.info}
            </span>
          </dt>
          <dd className="filmstrip-meta-value filmstrip-meta-value--justify filmstrip-mask">
            <span className="filmstrip-mask__in" style={{ '--i': 1 } as CSSProperties}>
              {shortCopy}
            </span>
          </dd>
        </div>

        <span className="filmstrip-meta-divider" aria-hidden="true" />

        <div className="filmstrip-meta-row">
          <dt className="filmstrip-meta-label filmstrip-mask">
            <span className="filmstrip-mask__in" style={{ '--i': 2 } as CSSProperties}>
              {t.filmstrip.labels.category}
            </span>
          </dt>
          <dd className="filmstrip-meta-value filmstrip-mask">
            <span className="filmstrip-mask__in" style={{ '--i': 2 } as CSSProperties}>
              {isReferenceSlide ? t.filmstrip.referenceCategory : exhibit.category}
            </span>
          </dd>
        </div>

        {!isReferenceSlide && exhibit.place && (
          <>
            <span className="filmstrip-meta-divider" aria-hidden="true" />
            <div className="filmstrip-meta-row">
              <dt className="filmstrip-meta-label filmstrip-mask">
                <span className="filmstrip-mask__in" style={{ '--i': 3 } as CSSProperties}>
                  {t.filmstrip.labels.material}
                </span>
              </dt>
              <dd className="filmstrip-meta-value filmstrip-mask">
                <span className="filmstrip-mask__in" style={{ '--i': 3 } as CSSProperties}>
                  {exhibit.place}
                </span>
              </dd>
            </div>
          </>
        )}

        {showYear && (
          <>
            <span className="filmstrip-meta-divider" aria-hidden="true" />
            <div className="filmstrip-meta-row">
              <dt className="filmstrip-meta-label filmstrip-mask">
                <span className="filmstrip-mask__in" style={{ '--i': 4 } as CSSProperties}>
                  {t.filmstrip.labels.year}
                </span>
              </dt>
              <dd className="filmstrip-meta-value filmstrip-mask">
                <span className="filmstrip-mask__in" style={{ '--i': 4 } as CSSProperties}>
                  {exhibit.year}
                </span>
              </dd>
            </div>
          </>
        )}
      </dl>
    </footer>
  );
}
