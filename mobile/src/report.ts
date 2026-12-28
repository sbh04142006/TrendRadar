import DOMPurify from 'dompurify';

// 原页面的保存按钮依赖被移除的内联脚本，由 App 顶栏的分享功能代替
const CONTAINER_STYLE = `<style>
  .save-buttons { display: none !important; }
  body { padding-bottom: 40px !important; }
</style>`;

/**
 * 清洗报告 HTML。
 *
 * 报告与 App 同源渲染，能接触到原生桥，因此远程内容里的脚本一律不执行。
 */
export function prepareReport(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  if (!doc.querySelector('.container .header')) {
    throw new Error('这个网址返回的不是 TrendRadar 报告');
  }
  const clean = DOMPurify.sanitize(html, {
    WHOLE_DOCUMENT: true,
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['form', 'input', 'textarea', 'select', 'iframe'],
  });
  return `<!DOCTYPE html>${clean.replace('</head>', () => `${CONTAINER_STYLE}</head>`)}`;
}

/** 返回链接的绝对地址；非 http(s) 链接返回 null。 */
export function externalUrl(anchor: Element, base: string): string | null {
  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#')) return null;
  try {
    const url = new URL(href, base);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}
