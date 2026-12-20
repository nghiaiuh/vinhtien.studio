'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type HomeCornerBarProps = {
  modalIsOpen: boolean;
};

export default function HomeCornerBar({ modalIsOpen }: HomeCornerBarProps) {
  const [clock, setClock] = useState('');

  useEffect(() => {
    const formatClock = () => {
      try {
        return new Intl.DateTimeFormat('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
      } catch {
        return '';
      }
    };
    setClock(formatClock());
    const id = window.setInterval(() => setClock(formatClock()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      className="home-corner-bar"
      aria-hidden={modalIsOpen ? true : undefined}
    >
      <span aria-hidden="true" />
      <span className="home-corner-bar__center">
        <span>© 2026 Điêu Khắc Vĩnh Tiến</span>
        <span className="home-corner-bar__sep" aria-hidden="true"> | </span>
        <Link href="/legal">Legal &amp; Privacy</Link>
        <span className="home-corner-bar__sep" aria-hidden="true"> | </span>
        <span>Made by Nghia Phan</span>
      </span>
      <span className="home-corner-bar__right" suppressHydrationWarning>
        <span className="home-corner-bar__city">Ho Chi Minh</span>
        {clock ? <span className="home-corner-bar__time">{clock}</span> : null}
      </span>
    </div>
  );
}
