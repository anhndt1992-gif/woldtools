import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
/** Loại file app nhận từ nút Chia sẻ (Android) và từ "Mở bằng" (Windows, Mac, Chromebook) */
const LOAI: Record<string, string[]> = {
  'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'], 'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'application/vnd.ms-excel': ['.xls'], 'text/csv': ['.csv'],
  'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'], 'image/heic': ['.heic'], 'image/heif': ['.heif'],
  'text/plain': ['.txt'], 'text/xml': ['.xml'], 'application/zip': ['.zip'],
};
const icons = [{ src: '/icon/192.png', sizes: '192x192', type: 'image/png' }];
export default function manifest(): MetadataRoute.Manifest {
  return { id: '/', name: 'WoldTools, công cụ văn phòng', short_name: 'WoldTools', description: SITE.desc, lang: 'vi', dir: 'ltr', start_url: '/', scope: '/', display: 'standalone', display_override: ['standalone', 'minimal-ui'], background_color: '#f1f4f9', theme_color: '#1f3fae', categories: ['productivity', 'business', 'utilities'],
    icons: [...icons, { src: '/icon/512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    shortcuts: [{ name: 'Gộp PDF', url: '/cong-cu/gop-pdf', icons }, { name: 'Scan tài liệu', url: '/cong-cu/scan-tai-lieu', icons }, { name: 'Mẫu Word, Excel', url: '/mau', icons }, { name: 'Sổ tay', url: '/so-tay', icons }],
    share_target: { action: '/nhan-file', method: 'POST', enctype: 'multipart/form-data', params: { title: 'tieu_de', text: 'chu', url: 'lien_ket', files: [{ name: 'file', accept: [...new Set([...Object.keys(LOAI), 'image/*', 'application/x-zip-compressed', 'application/xml', ...Object.values(LOAI).flat()])] }] } },
    file_handlers: [{ action: '/', accept: LOAI }] };
}
