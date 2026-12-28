const PRIVATE_IPV4 = /^(?:127|10)\.|^192\.168\.|^172\.(?:1[6-9]|2\d|3[01])\.|^169\.254\./;

export function isPrivateHost(hostname: string): boolean {
  const isIpv4 = /^\d+\.\d+\.\d+\.\d+$/.test(hostname);
  if (isIpv4) return PRIVATE_IPV4.test(hostname);
  return hostname === 'localhost' || hostname.endsWith('.local');
}

/** 规范化用户输入的报告网址，不合法时抛出可直接展示的错误。 */
export function normalizeReportUrl(input: string): string {
  const text = input.trim();
  if (!text) throw new Error('请填写报告网址');

  let url: URL;
  try {
    if (/^[a-z][a-z\d+.-]*:\/\//i.test(text)) {
      url = new URL(text);
    } else {
      url = new URL(`https://${text}`);
      if (isPrivateHost(url.hostname)) url = new URL(`http://${text}`);
    }
  } catch {
    throw new Error('网址格式不正确');
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('只支持 http 或 https 网址');
  }
  if (url.protocol === 'http:' && !isPrivateHost(url.hostname)) {
    throw new Error('公网地址必须使用 https');
  }
  url.hash = '';
  return url.href;
}
