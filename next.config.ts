import type { NextConfig } from 'next';
const supa = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const dev = process.env.NODE_ENV !== 'production';
/** Chỉ mở cửa cho Google khi đã khai mã ứng dụng, dùng ở nút Đưa lên Google Trang tính */
const gg = !!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net${gg ? ' https://accounts.google.com/gsi/client' : ''}${dev ? " 'unsafe-eval'" : ''}`,
  "script-src-attr 'none'", // chặn mã gắn trong thuộc tính HTML (onerror=, onclick=), nơi nội dung lạ hay lợi dụng
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", "font-src 'self' data: blob:", "media-src 'self' blob:",
  `connect-src 'self' data: blob: https://cdn.jsdelivr.net ${supa}${gg ? ' https://www.googleapis.com https://sheets.googleapis.com https://accounts.google.com/gsi/' : ''}`,
  "worker-src 'self' blob:", `frame-src 'self' blob:${gg ? ' https://accounts.google.com/gsi/' : ''}`, "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');
export default {
  poweredByHeader: false,
  reactStrictMode: true,
  env: { NEXT_PUBLIC_VERSION: (process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7) },
  /** Địa chỉ cũ của trang dịch vụ đã gửi cho khách. Phần sau dấu ? như mã phiếu được giữ nguyên */
  async redirects() { return [{ source: '/lam-file-excel', destination: '/dich-vu-lam-file', permanent: true }]; },
  async headers() {
    return [
      { source: '/:path*', headers: [
        { key: 'Content-Security-Policy', value: csp }, { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=()' },
      ] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/fonts/:f*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/icon/:f(bo-.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/vendor/:f*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
} satisfies NextConfig;
