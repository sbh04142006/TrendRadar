import { describe, expect, it } from 'vitest';
import { normalizeReportUrl } from '../src/source';

describe('normalizeReportUrl', () => {
  it.each([
    ['https://me.github.io/TrendRadar/', 'https://me.github.io/TrendRadar/'],
    ['  me.github.io/TrendRadar  ', 'https://me.github.io/TrendRadar'],
    ['192.168.1.20:8080', 'http://192.168.1.20:8080/'],
    ['http://172.20.0.5/index.html#top', 'http://172.20.0.5/index.html'],
    ['http://nas.local:8080', 'http://nas.local:8080/'],
  ])('接受 %s', (input, expected) => {
    expect(normalizeReportUrl(input)).toBe(expected);
  });

  it.each([
    ['', '请填写'],
    ['http://example.com', 'https'],
    ['http://172.32.0.1', 'https'],
    ['http://10.evil.com', 'https'],
    ['http://192.168.1.1.evil.com', 'https'],
    ['file:///etc/passwd', '只支持'],
    ['https://', '格式'],
  ])('拒绝 %s', (input, message) => {
    expect(() => normalizeReportUrl(input)).toThrow(message);
  });
});
