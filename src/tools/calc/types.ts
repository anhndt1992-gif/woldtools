export type Field = {
  id: string; label: string; type: 'money' | 'number' | 'percent' | 'date' | 'select' | 'text' | 'check' | 'area';
  def?: string; options?: [string, string][]; hint?: string; unit?: string; show?: (v: Vals) => boolean; optional?: boolean;
};
/** Giá trị đã đọc: số cho money/number/percent, chuỗi cho phần còn lại, '1' hoặc '' cho check */
export type Vals = Record<string, any>;
export type Row = { label: string; value: string; strong?: boolean; sub?: boolean };
export type Result = {
  main: { label: string; value: string }; rows?: Row[]; note?: string; words?: string;
  table?: { head: string[]; rows: (string | number)[][]; file: string };
};
export type Calc = { fields: Field[]; compute: (v: Vals) => Result | string; src?: string };
