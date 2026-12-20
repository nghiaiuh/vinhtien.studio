'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { careerFocuses, contactReasons } from '@/features/routes/config/route-content';

type InquiryFormViewProps = {
  section: 'contact' | 'careers';
};

export default function InquiryFormView({ section }: InquiryFormViewProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState('');
  const [notice, setNotice] = useState('');
  const options = section === 'contact' ? contactReasons : careerFocuses;
  const fieldLabel = section === 'contact' ? 'Lĩnh vực quan tâm' : 'Vị trí quan tâm';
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
    setNotice(
      'Đây là biểu mẫu xem trước; thông tin chưa được gửi đi vì website chưa kết nối hệ thống nhận dữ liệu.'
    );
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
    <section className="route-form-page">
      <span>VĨNH TIẾN · {section.toUpperCase()}</span>
      <h1>{section === 'contact' ? 'Let’s talk.' : 'Work with us.'}</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Tên
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          Email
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
            <span>{selectedOption || `Chọn ${fieldLabel.toLowerCase()}`}</span>
            <i aria-hidden="true">{dropdownOpen ? '−' : '+'}</i>
          </button>
          {dropdownOpen && (
            <ul role="listbox" aria-label={fieldLabel}>
              {options.map((opt, index) => (
                <li key={opt}>
                  <button
                    type="button"
                    role="option"
                    ref={(element) => { optionsRef.current[index] = element; }}
                    aria-selected={selectedOption === opt}
                    onKeyDown={(event) => handleOptionKeyDown(event, index)}
                    onClick={() => {
                      setSelectedOption(opt);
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
            Liên kết Portfolio / CV
            <input name="portfolio" type="url" placeholder="https://..." />
          </label>
        )}
        <label>
          Lời nhắn
          <textarea name="message" rows={4} required />
        </label>
        <button type="submit">GỬI LỜI NHẮN ↗</button>
        {notice && <p role="status">{notice}</p>}
      </form>
    </section>
  );
}
