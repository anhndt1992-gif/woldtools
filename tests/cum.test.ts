import { describe, expect, it } from 'vitest';
import { cumOf, lienQuan } from '@/tools/nhom';
import { byGroup, GROUPS, TOOL_MAP, TOOLS } from '@/tools/registry';
describe('chia nhỏ nhóm công cụ', () => {
  for (const g of GROUPS) it(`${g.name}: đủ công cụ, không trùng, không sót vào "Việc khác"`, () => {
    const c = cumOf(g.id), l = c.flatMap(([, x]) => x); expect([...l].sort()).toEqual(byGroup(g.id).map((t) => t.slug).sort()); expect(c.map(([n]) => n)).not.toContain('Việc khác');
  });
});
it('việc liên quan: đủ sáu, có thật, không trỏ về chính nó', () => { for (const t of TOOLS) { const l = lienQuan(t.slug, t.group); expect([t.slug, new Set(l).size]).toEqual([t.slug, 6]); expect(l).not.toContain(t.slug); expect(l.filter((s) => !TOOL_MAP[s])).toEqual([]); } });
