/** Mấy tờ giấy cài trong bìa hồ sơ ở trang chủ */
const To = ({ x, y, mau, ten, children }: { x: number; y: number; mau: string; ten: string; children: React.ReactNode }) => <g transform={`translate(${x} ${y})`}><path d="M6 0h72l18 18v190H0V6a6 6 0 0 1 6-6z" fill="#fff" stroke="#b9c8e9" strokeWidth="1.500" /><path d="M78 0l18 18H82a4 4 0 0 1-4-4z" fill="#d6e1f8" /><rect x="11" y="13" width="46" height="21" rx="4" fill={mau} /><text x="34" y="28" textAnchor="middle" fontSize="12.500" fontWeight="600" fill="#fff" fontFamily="var(--font)">{ten}</text>{children}</g>;
const dong = (l: number[]) => l.map((w, i) => <rect key={i} x="11" y={50 + i * 13} width={w} height="5" rx="2.500" fill="#dbe3f3" />);
export const Giay = () => <span className="giay" aria-hidden="true"><svg viewBox="0 0 262 176"><clipPath id="khe"><path d="M0 0h262v170H0z" /></clipPath><g clipPath="url(#khe)">
  <To x={6} y={54} mau="#c7372f" ten="PDF">{dong([74, 66, 74, 48, 70, 74])}</To><To x={83} y={30} mau="#2b579a" ten="Word">{dong([74, 58, 74, 70, 44, 74, 62])}</To>
  <To x={160} y={6} mau="#217346" ten="Excel"><path d="M11 48h74v96H11zM11 64h74M11 80h74M11 96h74M11 112h74M11 128h74M36 48v96M61 48v96" fill="none" stroke="#cfe0d6" strokeWidth="1.500" /></To></g>
  <path d="M3 171h256" stroke="#8ea5da" strokeWidth="4" strokeLinecap="round" /></svg></span>;
