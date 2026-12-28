import { describe, expect, it } from 'vitest';
import { splitSegments } from '../src/capture';

describe('splitSegments', () => {
  it('短报告只生成一张', () => {
    expect(splitSegments([100, 200], 300, 1000)).toEqual([{ start: 0, end: 300 }]);
  });

  it('沿新闻条目边界切分', () => {
    expect(splitSegments([400, 900, 1300, 1800], 2000, 1000)).toEqual([
      { start: 0, end: 900 },
      { start: 900, end: 1800 },
      { start: 1800, end: 2000 },
    ]);
  });

  it('单个条目超过上限时硬切，不会死循环', () => {
    expect(splitSegments([], 2500, 1000)).toEqual([
      { start: 0, end: 1000 },
      { start: 1000, end: 2000 },
      { start: 2000, end: 2500 },
    ]);
  });
});
