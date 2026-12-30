'use client';
import { useEffect, useRef, type RefObject } from 'react';

/** Khung xem file Word thành từng trang giấy */
export default function WordView({ file, height, onPages, onFail, frame }: { file: Blob; height: string | number; onPages?: (n: number) => void; onFail?: (e: unknown) => void; frame?: RefObject<HTMLIFrameElement | null> }) {
  const own = useRef<HTMLIFrameElement>(null), ref = frame ?? own;
  useEffect(() => {
    let on = true; (async () => { const { openWord, sheetIn } = await import('@/lib/docxpages'); if (!on || !ref.current) return; const n = await openWord(file, sheetIn(ref.current), () => on); const d = ref.current?.contentDocument; if (d) for (const e of [d.body, d.querySelector<HTMLElement>('.dx-wrapper')]) if (e) e.style.background = 'transparent'; /* để lộ nền của khung ngoài, đổi theo sáng tối */ if (on && n) onPages?.(n); })().catch((e) => { if (on) onFail?.(e); });
    return () => { on = false; };
  }, [file]); // eslint-disable-line react-hooks/exhaustive-deps
  // sandbox không có allow-scripts: dù file có mã gì thì trong khung này cũng không chạy được. allow-modals để gọi được hộp in
  return <iframe ref={ref} sandbox="allow-same-origin allow-modals" title="Bản xem trước file Word" className="wordview" style={{ height }} />;
}
