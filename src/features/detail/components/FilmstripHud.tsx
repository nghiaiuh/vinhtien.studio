'use client';

import type { RefObject } from 'react';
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
  return (
    <header className="filmstrip-hud-top">
      <div className="filmstrip-brand">
        <span className="filmstrip-brand__name">Vĩnh Tiến Studio</span>
      </div>

      <button
        type="button"
        className={`filmstrip-wave-toggle${paused ? ' is-paused' : ''}`}
        onClick={onTogglePaused}
        disabled={focused}
        aria-hidden={focused || undefined}
        tabIndex={focused ? -1 : undefined}
        aria-pressed={paused}
        aria-label={paused ? 'Tiếp tục trôi tự động' : 'Tạm dừng trôi tự động'}
        title={paused ? 'Tiếp tục trôi tự động' : 'Tạm dừng trôi tự động'}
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
        aria-label={focused ? 'Thu nhỏ thư viện ảnh' : 'Đóng trình xem thước phim'}
      >
        CLOSE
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
  return (
    <footer className="filmstrip-hud-bottom">
      <div className="filmstrip-title-block">
        <p className="filmstrip-subtitle">
          {isReferenceSlide ? 'Ảnh tham khảo · Người dùng cung cấp' : exhibit.subtitle}
        </p>
        <h2 className="filmstrip-title">{exhibit.title}</h2>
      </div>

      <div className="filmstrip-meta-block">
        <p className="filmstrip-copy">{shortCopy}</p>
        <div className="filmstrip-chips">
          <span className="filmstrip-chip">{exhibit.category}</span>
          {!isReferenceSlide && <span className="filmstrip-chip">{exhibit.place}</span>}
          {!isReferenceSlide && <span className="filmstrip-chip">{exhibit.year}</span>}
          <span className="filmstrip-hint">Kéo · Lăn chuột · Click ảnh để phóng to</span>
        </div>
      </div>
    </footer>
  );
}
