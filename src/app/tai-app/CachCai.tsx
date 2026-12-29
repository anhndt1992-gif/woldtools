'use client';
import { type ReactNode, useSyncExternalStore } from 'react';
import { BT, O } from '@/components/BT';
import { cai, useCaiApp } from '@/components/CaiApp';
import { copy } from '@/lib/file';
type Ma = 'zalo' | 'facebook' | 'messenger' | 'trong-app' | 'android' | 'samsung' | 'iphone' | 'iphone-khac' | 'chrome' | 'edge' | 'safari' | 'firefox-win' | 'firefox';
type May = { ma: Ma; ios: boolean; android: boolean };
let nho: May | null = null;
/** Đang dùng máy gì, trình duyệt gì. iPad tự nhận là Mac nên phải xem thêm màn hình cảm ứng */
function nhanMay(): May {
  if (nho) return nho; const u = navigator.userAgent, co = (r: RegExp) => r.test(u), android = co(/Android/), ios = co(/iPhone|iPad|iPod/) || (co(/Macintosh/) && navigator.maxTouchPoints > 1), khac = co(/CriOS|FxiOS|EdgiOS|OPiOS|coc_coc/i);
  const ma: Ma = co(/Zalo/i) ? 'zalo' : co(/Orca|Messenger/i) ? 'messenger' : co(/FBAN|FBAV|FB_IAB/) ? 'facebook' : co(/Instagram|Bytedance|musical_ly|trill|TikTok|; wv\)/i) || (ios && !khac && !co(/Safari\//)) ? 'trong-app'
    : ios ? (khac ? 'iphone-khac' : 'iphone') : co(/Firefox\//) ? (co(/Windows/) ? 'firefox-win' : 'firefox') : co(/SamsungBrowser/) ? 'samsung' : android ? 'android' : co(/Edg\//) ? 'edge' : co(/Chrome\//) ? 'chrome' : co(/Macintosh/) ? 'safari' : 'firefox';
  return (nho = { ma, ios, android });
}

/* Hình minh hoạ: vẽ bằng khung và nét đơn giản, chỉ để biết nhìn vào đâu */
const KY = {
  doc: <><circle cx="12" cy="5.500" r="1.800" /><circle cx="12" cy="12" r="1.800" /><circle cx="12" cy="18.500" r="1.800" /></>, ngang: <><circle cx="5.500" cy="12" r="1.800" /><circle cx="12" cy="12" r="1.800" /><circle cx="18.500" cy="12" r="1.800" /></>,
  gach: <path d="M4 7h16M4 12h16M4 17h16" className="ta-net" />, chia: <path d="M12 15V3.500M8 7l4-3.800L16 7M8 10.500H6v10h12v-10h-2" className="ta-net" />, cai: <path d="M12 4v8.500M8.500 9.500 12 13l3.500-3.500M9 4H4v12h16v-5M9 20h6" className="ta-net" />, the: <path d="M4 5h16v14H4zM4 15h16M8 17h2" className="ta-net" />,
};
type Ky = keyof typeof KY;
const K = ({ k }: { k: Ky }) => <svg viewBox="0 0 24 24">{KY[k]}</svg>;
const Thanh = ({ k, duoi }: { k: Ky; duoi?: boolean }) => <span className={duoi ? 'ta-hinh ta-duoi' : 'ta-hinh'} aria-hidden="true"><span className="ta-thanh"><i>WoldTools</i><b><K k={k} /></b></span><span className="ta-trang"><i /><i /><i /></span></span>;
const Muc = ({ chu, k }: { chu: string; k?: Ky }) => <span className="ta-hinh" aria-hidden="true"><span className="ta-muc"><i /><b>{k && <K k={k} />}{chu}</b><i /><i /></span></span>;
const Hop = ({ nut }: { nut: string }) => <span className="ta-hinh" aria-hidden="true"><span className="ta-hop"><img src="/icon/192.png" width={34} height={34} alt="" /><span>WoldTools</span><b>{nut}</b></span></span>;
type Cach = { ten: string; dt: boolean; dau?: ReactNode; buoc: [ReactNode, ReactNode][]; cuoi?: ReactNode };
const B = ({ children }: { children: ReactNode }) => <b className="b">{children}</b>;
const ROI = 'Vào lại trang này trong trình duyệt vừa mở để xem cách cài.', KHONG = (ten: string) => `Trình duyệt bên trong ${ten} không cài được app. Hãy mở WoldTools bằng trình duyệt của máy rồi cài, chỉ mất vài giây.`;
const IOS: Cach['buoc'] = [[<>Kéo danh sách lên, chọn <B>Thêm vào Màn hình chính</B>. Không thấy thì chạm <B>Sửa tác vụ</B> ở cuối danh sách.</>, <Muc key="2" chu="Thêm vào Màn hình chính" />], [<>Để bật <B>Mở dưới dạng ứng dụng web</B> rồi chạm <B>Thêm</B>.</>, <Hop key="3" nut="Thêm" />]];
const CACH: Record<Ma, Cach> = {
  zalo: { ten: 'Bạn đang mở web trong Zalo', dt: true, dau: KHONG('Zalo'), buoc: [['Chạm nút ba chấm ở góc trên bên phải.', <Thanh key="1" k="ngang" />], [<>Chọn <B>Mở bằng trình duyệt</B>. Tên nút có thể hơi khác tuỳ bản Zalo.</>, <Muc key="2" chu="Mở bằng trình duyệt" />], [ROI, <Hop key="3" nut="Cài đặt" />]],
    cuoi: <>Muốn Zalo luôn mở liên kết bằng trình duyệt: vào <B>Cá nhân</B>, chạm bánh răng, chọn <B>Quyền riêng tư</B>, <B>Tiện ích</B>, rồi bật <B>Mở bằng trình duyệt web</B>.</> },
  facebook: { ten: 'Bạn đang mở web trong Facebook', dt: true, dau: KHONG('Facebook'), buoc: [['Chạm nút ba chấm ở góc màn hình.', <Thanh key="1" k="ngang" />], [<>Chọn <B>Mở trong trình duyệt</B>. Tên nút có thể hơi khác tuỳ bản Facebook.</>, <Muc key="2" chu="Mở trong trình duyệt" />], [ROI, <Hop key="3" nut="Cài đặt" />]] },
  messenger: { ten: 'Bạn đang mở web trong Messenger', dt: true, dau: KHONG('Messenger'), buoc: [['Chạm nút ba chấm hoặc nút Chia sẻ ở góc màn hình.', <Thanh key="1" k="ngang" />], [<>Chọn <B>Mở trong trình duyệt</B> hoặc <B>Mở bằng Safari</B>.</>, <Muc key="2" chu="Mở trong trình duyệt" />], [ROI, <Hop key="3" nut="Cài đặt" />]] },
  'trong-app': { ten: 'Bạn đang mở web trong một app khác', dt: true, dau: `${KHONG('Zalo, Facebook, Messenger, TikTok')}`, buoc: [['Chạm nút ba chấm ở góc màn hình.', <Thanh key="1" k="ngang" />], [<>Chọn <B>Mở bằng trình duyệt</B> hoặc <B>Mở trong trình duyệt</B>.</>, <Muc key="2" chu="Mở bằng trình duyệt" />], [ROI, <Hop key="3" nut="Cài đặt" />]] },
  android: { ten: 'Cài trên điện thoại Android', dt: true, buoc: [['Chạm nút ba chấm ở góc trên bên phải của Chrome.', <Thanh key="1" k="doc" />], [<>Chọn <B>Cài đặt và tạo lối tắt</B>. Bản Chrome cũ ghi là <B>Thêm vào màn hình chính</B>.</>, <Muc key="2" chu="Cài đặt và tạo lối tắt" k="cai" />], [<>Chạm <B>Cài đặt</B>. Biểu tượng WoldTools sẽ nằm ở màn hình chính.</>, <Hop key="3" nut="Cài đặt" />]], cuoi: 'Cốc Cốc và Edge trên Android làm tương tự, tên nút có thể hơi khác.' },
  samsung: { ten: 'Cài bằng Samsung Internet', dt: true, buoc: [['Chạm nút ba gạch ở góc dưới bên phải.', <Thanh key="1" k="gach" duoi />], [<>Chọn <B>Thêm trang vào</B>, rồi chọn <B>Màn hình chờ</B>.</>, <Muc key="2" chu="Màn hình chờ" />], [<>Chạm <B>Cài đặt</B> hoặc <B>Thêm</B>.</>, <Hop key="3" nut="Cài đặt" />]], cuoi: 'Tên nút có thể hơi khác tuỳ đời máy. Không thấy thì mở web bằng Chrome rồi cài.' },
  iphone: { ten: 'Cài trên iPhone, iPad', dt: true, buoc: [[<>Trong Safari, chạm nút <B>Chia sẻ</B> (ô vuông có mũi tên lên). Không thấy thì chạm nút ba chấm cạnh thanh địa chỉ trước.</>, <Thanh key="1" k="chia" duoi />], ...IOS] },
  'iphone-khac': { ten: 'Cài trên iPhone, iPad', dt: true, buoc: [[<>Chạm nút <B>Chia sẻ</B> (ô vuông có mũi tên lên) trên thanh địa chỉ.</>, <Thanh key="1" k="chia" />], ...IOS], cuoi: 'Không thấy các mục này thì chép địa chỉ web, dán vào Safari rồi làm lại.' },
  chrome: { ten: 'Cài trên máy tính bằng Chrome, Cốc Cốc', dt: false, buoc: [['Bấm biểu tượng màn hình có mũi tên xuống ở cuối thanh địa chỉ.', <Thanh key="1" k="cai" />], [<>Không thấy thì bấm nút ba chấm, chọn <B>Truyền, lưu và chia sẻ</B>, rồi <B>Cài đặt WoldTools</B>.</>, <Muc key="2" chu="Cài đặt WoldTools…" k="cai" />], [<>Bấm <B>Cài đặt</B>. WoldTools mở trong cửa sổ riêng.</>, <Hop key="3" nut="Cài đặt" />]] },
  edge: { ten: 'Cài trên máy tính bằng Edge', dt: false, buoc: [['Bấm nút ba chấm ngang ở góc trên bên phải.', <Thanh key="1" k="ngang" />], [<>Chọn <B>Công cụ khác</B>, <B>Ứng dụng</B>, rồi <B>Cài đặt WoldTools</B>.</>, <Muc key="2" chu="Cài đặt WoldTools" k="cai" />], [<>Bấm <B>Cài đặt</B>. WoldTools mở trong cửa sổ riêng.</>, <Hop key="3" nut="Cài đặt" />]] },
  safari: { ten: 'Cài trên Mac bằng Safari', dt: false, buoc: [[<>Trên thanh menu, bấm <B>Tệp</B>.</>, <Muc key="1" chu="Tệp" />], [<>Chọn <B>Thêm vào Dock</B>.</>, <Muc key="2" chu="Thêm vào Dock…" />], [<>Bấm <B>Thêm</B>. WoldTools nằm trên thanh Dock.</>, <Hop key="3" nut="Thêm" />]], cuoi: 'Cần macOS Sonoma 14 trở lên. Máy cũ hơn thì cài bằng Chrome hoặc Edge.' },
  'firefox-win': { ten: 'Cài trên Windows bằng Firefox', dt: false, buoc: [[<>Bấm biểu tượng <B>Thêm thẻ vào thanh tác vụ</B> ở cuối thanh địa chỉ.</>, <Thanh key="1" k="the" />], ['WoldTools mở trong cửa sổ riêng và nằm trên thanh tác vụ.', <Hop key="2" nut="Thêm" />]], cuoi: 'Cần Firefox 143 trở lên. Muốn mở file bằng chuột phải thì cài bằng Chrome hoặc Edge.' },
  firefox: { ten: 'Firefox trên máy này chưa cài được app', dt: false, dau: 'Bạn vẫn dùng web bình thường. Muốn cài thì chép địa chỉ, mở bằng Chrome hoặc Edge.', buoc: [] },
};
const KHAC: Ma[] = ['android', 'samsung', 'iphone', 'chrome', 'edge', 'safari', 'firefox-win', 'trong-app'];
const TRUNG: Partial<Record<Ma, Ma>> = { zalo: 'trong-app', facebook: 'trong-app', messenger: 'trong-app', 'iphone-khac': 'iphone', firefox: 'firefox-win' };
const Buoc = ({ c }: { c: Cach }) => <>{!!c.buoc.length && <ol className="ta-buoc">{c.buoc.map(([chu, hinh], i) => <li key={i}>{hinh}<p>{chu}</p></li>)}</ol>}{c.cuoi && <p className="note">{c.cuoi}</p>}</>;
const Chep = ({ dac }: { dac?: boolean }) => <button type="button" className={dac ? 'btn' : 'btn alt'} onClick={() => copy(`${location.origin}/tai-app`)}><BT id="u-chep" />Chép địa chỉ web</button>;
export default function CachCai() {
  const m = useSyncExternalStore(() => () => {}, nhanMay, () => null), t = useCaiApp(), c = m && CACH[m.ma], trong = !!m && (m.ma === 'trong-app' || TRUNG[m.ma] === 'trong-app');
  return <><section className={m ? 'ta-cach ta-chinh panel' : 'ta-cach ta-cho panel'}>
    {!c || !m ? <p className="soft">Đang xem bạn dùng máy gì…</p> : t === 'app' ? <><h2><O id="u-xong" dac />Bạn đang dùng bản đã cài</h2><p>Lần sau cứ bấm biểu tượng WoldTools trong máy là mở. Muốn dùng cả khi mất mạng thì bấm nút lưu sẵn ở dưới.</p></>
      : t === 'xong' ? <><h2><O id="u-xong" dac />Đã cài xong</h2><p>Mở WoldTools bằng biểu tượng {c.dt ? 'ở màn hình chính của điện thoại' : 'trong danh sách ứng dụng của máy'}. Bạn có thể đóng trang này.</p></>
      : <><h2><O id={c.dt ? 'u-dien-thoai' : 'u-may'} dac />{c.ten}</h2>{c.dau && <p>{c.dau}</p>}
        {t === 'duoc' && <div className="ta-ngay"><button type="button" className="btn" onClick={() => void cai()}><BT id="u-tai" />Cài WoldTools</button><p className="soft">Bấm nút rồi chọn <B>Cài đặt</B> là xong. Không thấy gì hiện ra thì làm theo ba bước dưới đây.</p></div>}
        {trong && <div className="bar">{m.android && <a className="btn" href={`intent://${location.host}/tai-app#Intent;scheme=https;package=com.android.chrome;end`}><BT id="u-dien-thoai" />Mở bằng Chrome</a>}<Chep dac={!m.android} /></div>}{m.ma === 'firefox' && <div className="bar"><Chep dac /></div>}
        <Buoc c={c} />{m.ma === 'iphone-khac' && <div className="bar"><Chep /></div>}</>}
  </section>
    <section className="ta-khac"><h2>Cách cài trên máy khác</h2>{KHAC.filter((x) => !m || (x !== m.ma && x !== TRUNG[m.ma])).map((x) => <details key={x}><summary><BT id={CACH[x].dt ? 'u-dien-thoai' : 'u-may'} />{x === 'trong-app' ? 'Đang mở web trong Zalo, Facebook, Messenger' : CACH[x].ten}<BT id="u-xuong" /></summary><div>{CACH[x].dau && <p>{CACH[x].dau}</p>}<Buoc c={CACH[x]} /></div></details>)}</section></>;
}
