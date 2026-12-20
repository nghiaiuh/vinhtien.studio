'use client';

import Link from 'next/link';

export function LegalView() {
  return (
    <section className="route-legal">
      <span>VĨNH TIẾN · LEGAL</span>
      <h1>Legal &amp; Privacy</h1>
      <p>
        Trang concept hiện không thu thập, lưu trữ hoặc gửi thông tin biểu mẫu hay cookie theo dõi.
        Nội dung pháp lý chính thức và danh mục dự án thực tế sẽ được cập nhật khi có tư liệu đã
        xác minh của Vĩnh Tiến.
      </p>
      <Link href="/">VỀ TRANG CHỦ ↗</Link>
    </section>
  );
}

export function NotFoundView() {
  return (
    <section className="route-not-found">
      <span>404</span>
      <h1>Trang chưa có nội dung</h1>
      <Link href="/">VỀ TRANG CHỦ ↗</Link>
    </section>
  );
}
