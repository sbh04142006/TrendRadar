// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import sampleHtml from '../../index.html?raw';
import { externalUrl, prepareReport } from '../src/report';

const wrap = (body: string) =>
  `<html><head><style>.container{color:red}</style></head><body><div class="container"><div class="header"></div>${body}</div></body></html>`;

describe('prepareReport', () => {
  it('保留真实报告的样式和新闻链接，移除脚本', () => {
    const doc = new DOMParser().parseFromString(prepareReport(sampleHtml), 'text/html');
    const original = new DOMParser().parseFromString(sampleHtml, 'text/html');
    expect(doc.querySelectorAll('a.news-link').length).toBe(original.querySelectorAll('a.news-link').length);
    expect(doc.querySelector('style')?.textContent).toContain('.container');
    expect(doc.querySelectorAll('script, [onclick]').length).toBe(0);
  });

  it('移除可执行内容', () => {
    const html = prepareReport(
      wrap('<img src=x onerror="alert(1)"><a href="javascript:alert(1)">x</a><iframe src="https://a.com"></iframe>'),
    );
    expect(html).not.toMatch(/onerror|javascript:|<iframe/);
  });

  it('拒绝不是报告的页面', () => {
    expect(() => prepareReport('<h1>登录</h1>')).toThrow('不是 TrendRadar 报告');
  });
});

describe('externalUrl', () => {
  const anchor = (href: string) => {
    const a = document.createElement('a');
    a.setAttribute('href', href);
    return a;
  };

  it('只放行 http(s) 并解析相对地址', () => {
    expect(externalUrl(anchor('https://a.com/1'), 'https://b.com')).toBe('https://a.com/1');
    expect(externalUrl(anchor('/x'), 'https://b.com/y/')).toBe('https://b.com/x');
    expect(externalUrl(anchor('intent://x'), 'https://b.com')).toBeNull();
    expect(externalUrl(anchor('#top'), 'https://b.com')).toBeNull();
  });
});
