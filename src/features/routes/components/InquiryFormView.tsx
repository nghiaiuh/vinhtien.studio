'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useI18n } from '@/core/i18n/I18nProvider';

type InquiryFormViewProps = {
  section: 'contact' | 'careers';
};

export default function InquiryFormView({ section }: InquiryFormViewProps) {
  const { locale, t } = useI18n();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const options = section === 'contact' ? t.forms.contactReasons : t.forms.careerFocuses;
  const fieldLabel = t.forms.focusLabel[section];
  const selectedOption = selectedIndex !== null ? (options[selectedIndex] ?? '') : '';
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionsRef = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dropdownOpen]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  const focusOption = (index: number) => {
    optionsRef.current[(index + options.length) % options.length]?.focus();
  };
  const handleOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowDown') next = index + 1;
    else if (event.key === 'ArrowUp') next = index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = options.length - 1;
    else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setDropdownOpen(false);
      triggerRef.current?.focus();
      return;
    } else return;
    event.preventDefault();
    focusOption(next);
  };

  return (
    <section className="route-form-page" data-locale={locale}>
      <span>{t.forms.kicker(section)}</span>
      <h1>{t.forms.heading[section]}</h1>
      <form onSubmit={handleSubmit}>
        <label>
          {t.forms.name}
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          {t.forms.email}
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <div className="route-select-field">
          <span>{fieldLabel}</span>
          <button
            type="button"
            ref={triggerRef}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            onClick={() => setDropdownOpen((v) => !v)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
              event.preventDefault();
              if (!dropdownOpen) setDropdownOpen(true);
              requestAnimationFrame(() => focusOption(event.key === 'ArrowDown' ? 0 : options.length - 1));
            }}
          >
            <span>{selectedOption || t.forms.focusPlaceholder[section]}</span>
            <i aria-hidden="true">{dropdownOpen ? '−' : '+'}</i>
          </button>
          {dropdownOpen && (
            <ul role="listbox" aria-label={fieldLabel}>
              {options.map((opt, index) => (
                <li key={index}>
                  <button
                    type="button"
                    role="option"
                    ref={(element) => { optionsRef.current[index] = element; }}
                    aria-selected={selectedIndex === index}
                    onKeyDown={(event) => handleOptionKeyDown(event, index)}
                    onClick={() => {
                      setSelectedIndex(index);
                      setDropdownOpen(false);
                      triggerRef.current?.focus();
                    }}
                  >
                    {opt}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input type="hidden" name="focus" value={selectedOption} />
        </div>
        {section === 'careers' && (
          <label>
            {t.forms.portfolio}
            <input name="portfolio" type="url" placeholder="https://..." />
          </label>
        )}
        <label>
          {t.forms.message}
          <textarea name="message" rows={4} required />
        </label>
        <button type="submit">{t.forms.submit}</button>
        {submitted && <p role="status">{t.forms.previewNotice}</p>}
      </form>
    </section>
  );
}
