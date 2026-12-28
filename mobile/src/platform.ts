import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';

const URL_KEY = 'reportUrl';
const CACHE_FILE = 'report-cache.json';
const SHARE_DIR = 'share';

export interface CachedReport {
  url: string;
  html: string;
  fetchedAt: number;
}

export async function loadReportUrl(): Promise<string | null> {
  return (await Preferences.get({ key: URL_KEY })).value;
}

export async function saveReportUrl(url: string): Promise<void> {
  await Preferences.set({ key: URL_KEY, value: url });
}

export async function readCache(url: string): Promise<CachedReport | null> {
  try {
    const { data } = await Filesystem.readFile({
      path: CACHE_FILE,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    const cached = JSON.parse(data as string) as CachedReport;
    return cached.url === url ? cached : null;
  } catch {
    return null;
  }
}

/** 缓存只用于离线兜底，写入失败不影响本次阅读。 */
export async function writeCache(report: CachedReport): Promise<void> {
  try {
    await Filesystem.writeFile({
      path: CACHE_FILE,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      data: JSON.stringify(report),
    });
  } catch (error) {
    console.warn('报告缓存写入失败', error);
  }
}

/** 走原生网络层，不受 WebView 的跨域限制。 */
export async function fetchReport(url: string): Promise<string> {
  let response;
  try {
    response = await CapacitorHttp.get({
      url,
      headers: { 'Cache-Control': 'no-cache' },
      responseType: 'text',
      connectTimeout: 10_000,
      readTimeout: 20_000,
    });
  } catch {
    throw new Error('无法连接，请检查网络和网址');
  }
  if (response.status !== 200) throw new Error(`服务器返回 ${response.status}`);
  return String(response.data);
}

function downloadInBrowser(name: string, base64: string): void {
  const link = document.createElement('a');
  link.download = name;
  link.href = `data:image/png;base64,${base64}`;
  link.click();
}

export async function shareImages(images: string[]): Promise<void> {
  const now = new Date();
  const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes()]
    .map((part) => String(part).padStart(2, '0'))
    .join('');
  const names = images.map((_, i) => `TrendRadar_${stamp}_${i + 1}.png`);

  if (!Capacitor.isNativePlatform()) {
    images.forEach((image, i) => downloadInBrowser(names[i], image));
    return;
  }

  await Filesystem.rmdir({ path: SHARE_DIR, directory: Directory.Cache, recursive: true }).catch(() => {});
  const files: string[] = [];
  for (const [i, data] of images.entries()) {
    const { uri } = await Filesystem.writeFile({
      path: `${SHARE_DIR}/${names[i]}`,
      directory: Directory.Cache,
      data,
      recursive: true,
    });
    files.push(uri);
  }
  try {
    await Share.share({ files, dialogTitle: '分享热点报告' });
  } catch (error) {
    const cancelled = error instanceof Error && /cancel/i.test(error.message);
    if (!cancelled) throw error;
  }
}
