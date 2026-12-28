export type Col = { t: string; w: number; k?: 'text' | 'num' | 'money' | 'date' };
export type Field = { id: string; label: string; ex: string | string[][]; type?: 'text' | 'area' | 'date' | 'money' | 'num' | 'rows'; cols?: Col[]; hint?: string };
/** Dấu {id} là chỗ điền; {id:dai} ngày viết dài; {id:chu} tiền bằng chữ; để trống thì in dòng chấm. **chữ** là in đậm. */
export type Block =
  | { k: 'qh'; place?: string } | { k: 'cq'; so?: string; vv?: string; place?: string }
  | { k: 'h'; t: string; sub?: string } | { k: 'p'; t: string; in?: boolean; al?: 'c' | 'r'; b?: boolean; i?: boolean } | { k: 'li'; t: string }
  | { k: 'tb'; f: string; calc?: 'sum' | 'qty' | 'vat'; stt?: boolean } | { k: 'info'; rows: [string, string][] } | { k: 'sign'; cols: [string, string, string?][]; nn?: string };
export type Word = { fields: Field[]; blocks: Block[]; note?: string };
export type Vals = Record<string, string | string[][]>;
