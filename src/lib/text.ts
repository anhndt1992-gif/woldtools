export const deaccent = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
/** Khoá so khớp: không dấu, chữ thường, gọn khoảng trắng */
export const key = (s: string) => deaccent(String(s ?? '')).toLowerCase().replace(/\s+/g, ' ').trim();
export const slug = (s: string) => key(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function sentenceCase(s: string) {
  return s.toLocaleLowerCase('vi').replace(/(^\s*|[.!?…]\s+|\n\s*)(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('vi'));
}
export const titleCase = (s: string) =>
  s.toLocaleLowerCase('vi').replace(/(^|[\s\-("'“])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('vi'));
export const cleanName = (s: string) => titleCase(String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim());
export function splitName(full: string) {
  const p = cleanName(full).split(' ').filter(Boolean);
  return { ho: p.length > 1 ? p[0] : '', dem: p.slice(1, -1).join(' '), ten: p.at(-1) ?? '' };
}
/** Số di động VN về dạng 0xxxxxxxxx; trả '' nếu không nhận ra */
export function cleanPhone(s: string): string {
  let d = String(s ?? '').replace(/[^\d+]/g, '');
  d = d.replace(/^\+?84(?=\d{9,10}$)/, '0');
  if (/^[35789]\d{8}$/.test(d)) d = '0' + d; // Excel hay làm mất số 0 đầu
  return /^0[35789]\d{8}$/.test(d) || /^02\d{9}$/.test(d) ? d : '';
}
export function tidyText(s: string) {
  return s.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[​-‍﻿]/g, '').replace(/[ \t ]+/g, ' ')
    .replace(/ +([,.;:!?…)\]”])/g, '$1').replace(/([(\[“]) +/g, '$1')
    .replace(/([,;!?])(?=[\p{L}])/gu, '$1 ').replace(/([.:])(?=\p{Lu}\p{Ll})/gu, '$1 ')
    .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function countText(s: string) {
  const t = s.trim(), words = t ? t.split(/\s+/).length : 0;
  return {
    words, chars: [...s].length, charsNoSpace: [...s.replace(/\s/g, '')].length,
    sentences: t ? (t.match(/[^.!?…\n]+[.!?…]*/g) || []).filter((x) => /\p{L}|\d/u.test(x)).length : 0,
    paragraphs: t ? t.split(/\n+/).filter((x) => x.trim()).length : 0, lines: s ? s.split('\n').length : 0,
    readMin: words / 220,
  };
}
export function topWords(s: string, n = 15) {
  const m = new Map<string, number>();
  for (const w of s.toLocaleLowerCase('vi').match(/[\p{L}\d]+/gu) || []) if (w.length > 1) m.set(w, (m.get(w) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
}
export const findEmails = (s: string) => [...new Set(s.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || [])];
export const findLinks = (s: string) => [...new Set((s.match(/https?:\/\/[^\s<>"')\]]+/g) || []).map((x) => x.replace(/[.,;]+$/, '')))];
export const findPhones = (s: string) =>
  [...new Set((s.match(/(?:\+?84|0)(?:[\s.-]?\d){9,10}(?!\d)/g) || []).map(cleanPhone).filter(Boolean))];

// ---- Font cũ: TCVN3 (.VnTime) và VNI-Times ----
const U = 'àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ';
const T = 'µ¸¶·¹¨»¾¼½Æ©ÇÊÈÉË®ÌÐÎÏÑªÒÕÓÔÖ×ÝØÜÞßãáâä«åèæçé¬êíëìîïóñòô\u00adõøö÷ùúýûüþ';
const V = 'aø aù aû aõ aï aê aè aé aú aü aë aâ aà aá aå aã aä ñ eø eù eû eõ eï eâ eà eá eå eã eä ì í æ ó ò oø où oû oõ oï oâ oà oá oå oã oä ô ôø ôù ôû ôõ ôï uø uù uû uõ uï ö öø öù öû öõ öï yø yù yû yõ î'.split(' ');
const TU: Record<string, string> = { '¡': 'Ă', '¢': 'Â', '£': 'Ê', '¤': 'Ô', '¥': 'Ơ', '¦': 'Ư', '§': 'Đ' };
const t2u = new Map([...T].map((c, i) => [c, U[i]] as const)), u2t = new Map([...U].map((c, i) => [c, [...T][i]] as const));
for (const [a, b] of Object.entries(TU)) { t2u.set(a, b); u2t.set(b, a); }
export const tcvnToUni = (s: string) => [...s].map((c) => t2u.get(c) ?? c).join('');
export const uniToTcvn = (s: string) =>
  [...s.normalize('NFC')].map((c) => u2t.get(c) ?? u2t.get(c.toLocaleLowerCase('vi')) ?? c).join('');
const v2u = new Map<string, string>(), u2v = new Map<string, string>();
V.forEach((v, i) => {
  const lo = U[i], up = lo.toLocaleUpperCase('vi'), vu = v.toUpperCase();
  v2u.set(v, lo); v2u.set(vu, up); u2v.set(lo, v); u2v.set(up, vu);
  if (v.length === 2) v2u.set(v[0].toUpperCase() + v[1], up);
});
export function vniToUni(s: string) {
  let o = '';
  for (let i = 0; i < s.length; i++) {
    const two = v2u.get(s.slice(i, i + 2));
    if (two) { o += two; i++; } else o += v2u.get(s[i]) ?? s[i];
  }
  return o;
}
export const uniToVni = (s: string) => [...s.normalize('NFC')].map((c) => u2v.get(c) ?? c).join('');
/** Đoán bảng mã của đoạn chữ lỗi font */
export function guessEncoding(s: string): 'tcvn3' | 'vni' | 'unicode' {
  if (/[ăơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(s)) return 'unicode';
  const vni = (s.match(/[aeouyôöAEOUYÔÖ][øùûõïêèéúüëâàáåãäØÙÛÕÏÊÈÉÚÜËÂÀÁÅÃÄ]|ñ|Ñ/g) || []).length;
  const tcvn = (s.match(/[µ¸¶·¹¨»¾¼½©®ª«¬¡¢£¤¥¦§\u00ad×Þß÷þÆÇÌÐÎÏÑÒÓÔÖØÜ]/g) || []).length;
  return !vni && !tcvn ? 'unicode' : vni > tcvn ? 'vni' : 'tcvn3';
}

/** Khoá so khớp giữ dấu: không phân biệt hoa thường, dấu cách thừa, kiểu bỏ dấu cũ mới (hoà/hòa, thuý/thúy) */
const OLD = 'oà oá oả oã oạ oè oé oẻ oẽ oẹ uỳ uý uỷ uỹ uỵ'.split(' '), NEW = 'òa óa ỏa õa ọa òe óe ỏe õe ọe ùy úy ủy ũy ụy'.split(' ');
export function norm(s: string, loose = false) {
  if (loose) return key(s); let x = s.normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g, ' ').trim();
  if (/[oòóỏõọuùúủũụ]/.test(x)) OLD.forEach((o, i) => { if (x.includes(o)) x = x.replace(new RegExp(`(?<!q)${o}(?!\\p{L})`, 'gu'), NEW[i]); }); return x;
}
