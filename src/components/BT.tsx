import { BO } from '@/tools/bo';
/** Biểu tượng lấy từ bộ chung, id xem ở scripts/bieu-tuong.mjs */
export const BT = ({ id }: { id: string }) => <svg className="bt" viewBox="0 0 24 24" aria-hidden="true"><use href={`${BO}#${id}`} /></svg>;
export const O = ({ id, dac }: { id: string; dac?: boolean }) => <span className={dac ? 'o dac' : 'o'}><BT id={id} /></span>;
