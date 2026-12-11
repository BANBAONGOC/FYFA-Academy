import React from 'react';

/* Icon màu cho thanh thông tin ở ảnh bìa trang chủ. Vẽ bằng SVG, không cần tải ảnh. */

const Grad = ({ id, from = '#ffb02e', to = '#ec3c06' }) => (
  <defs>
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  </defs>
);

/** Giày đá bóng có vệt tốc độ */
export function BootIcon() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true">
      <Grad id="fy-ic-boot" />
      <g stroke="#ff7a3d" strokeWidth="3" strokeLinecap="round" opacity=".85">
        <path d="M3 20h12" /><path d="M1 28h14" /><path d="M5 36h10" />
      </g>
      <path d="M20 10c3-1 6 0 8 3l4 7c1 2 3 3 5 3l14 2c6 1 10 5 10 10v1c0 2-1 3-3 3H22c-3 0-5-2-5-5V15c0-2 1-4 3-5z" fill="url(#fy-ic-boot)" />
      <path d="M17 33h44v2c0 2-1 3-3 3H22c-3 0-5-2-5-5z" fill="#b92704" />
      <g fill="#7a1a02"><rect x="22" y="38" width="4" height="5" rx="1.5" /><rect x="34" y="38" width="4" height="5" rx="1.5" /><rect x="46" y="38" width="4" height="5" rx="1.5" /><rect x="55" y="38" width="4" height="4" rx="1.5" /></g>
      <g stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".9"><path d="M27 17l4-2" /><path d="M29 21l4-2" /><path d="M31 25l4-2" /></g>
    </svg>
  );
}

/** Nhóm ba người */
export function TeamIcon() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true">
      <Grad id="fy-ic-team" />
      <Grad id="fy-ic-team2" from="#ffc98a" to="#ff8a4c" />
      <circle cx="14" cy="15" r="6.5" fill="url(#fy-ic-team2)" />
      <circle cx="50" cy="15" r="6.5" fill="url(#fy-ic-team2)" />
      <path d="M2 40c0-8 5-14 12-14 4 0 7 2 9 5v9z" fill="url(#fy-ic-team2)" />
      <path d="M62 40c0-8-5-14-12-14-4 0-7 2-9 5v9z" fill="url(#fy-ic-team2)" />
      <circle cx="32" cy="13" r="8.5" fill="url(#fy-ic-team)" />
      <path d="M15 44c0-11 7.5-19 17-19s17 8 17 19z" fill="url(#fy-ic-team)" />
    </svg>
  );
}

/** Cọc tập (nón giao thông) */
export function ConeIcon() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true">
      <Grad id="fy-ic-cone" />
      <path d="M27 3h10l11 36H16z" fill="url(#fy-ic-cone)" />
      <path d="M24.6 13h14.8l2.2 7H22.4zM20.8 25.5h22.4l2.1 7H18.7z" fill="#fff" opacity=".92" />
      <rect x="9" y="38" width="46" height="7" rx="3" fill="#b92704" />
    </svg>
  );
}

/** Lịch (dùng trên khối cam) */
export function CalendarIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="9" width="36" height="33" rx="6" />
      <path d="M6 19h36M16 5v8M32 5v8" />
      <g fill="#fff" stroke="none"><rect x="13" y="25" width="5" height="5" rx="1" /><rect x="21.5" y="25" width="5" height="5" rx="1" /><rect x="30" y="25" width="5" height="5" rx="1" /><rect x="13" y="33" width="5" height="5" rx="1" /><rect x="21.5" y="33" width="5" height="5" rx="1" /></g>
    </svg>
  );
}
