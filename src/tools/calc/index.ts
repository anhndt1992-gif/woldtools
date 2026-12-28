import { luong } from './luong';
import { taichinh } from './taichinh';
import { thoigian } from './thoigian';
import type { Calc } from './types';
export const CALCS: Record<string, Calc> = { ...luong, ...taichinh, ...thoigian };
