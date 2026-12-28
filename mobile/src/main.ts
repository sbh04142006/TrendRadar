import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import sampleHtml from '../../index.html?raw';
import { captureReport } from './capture';
import { fetchReport, loadReportUrl, readCache, saveReportUrl, shareImages, writeCache } from './platform';
import { externalUrl, prepareReport } from './report';
import { normalizeReportUrl } from './source';
import './style.css';

const STALE_MS = 10 * 60 * 1000;
const SAMPLE_BASE = 'https://github.com/sansan0/TrendRadar';

function el<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const statusText = el('status');
const refreshButton = el<HTMLButtonElement>('refresh');
const shareButton = el<HTMLButtonElement>('share');
const settingsButton = el<HTMLButtonElement>('settings');
const frame = el<HTMLIFrameElement>('report');
const setup = el<HTMLFormElement>('setup');
const urlInput = el<HTMLInputElement>('url');
const setupError = el('setup-error');
const saveButton = el<HTMLButtonElement>('save');
const sampleButton = el<HTMLButtonElement>('sample');
const cancelButton = el<HTMLButtonElement>('cancel');

let reportUrl: string | null = null;
let baseUrl = SAMPLE_BASE;
let fetchedAt = 0;
let hasReport = false;
let currentHtml = '';
let refreshing = false;
let sharing = false;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : '出错了，请重试';
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function updateControls(): void {
  const inSetup = !setup.hidden;
  refreshButton.disabled = inSetup || refreshing || sharing || !reportUrl;
  shareButton.disabled = inSetup || refreshing || sharing || !hasReport;
  settingsButton.disabled = inSetup;
}

function openSetup(): void {
  urlInput.value = reportUrl ?? '';
  setupError.textContent = '';
  cancelButton.hidden = !hasReport;
  setup.hidden = false;
  updateControls();
}

function closeSetup(): void {
  setup.hidden = true;
  urlInput.blur();
  updateControls();
}

function showReport(html: string, base: string): void {
  // 内容没变时不重载，保留阅读位置
  if (html !== currentHtml) {
    frame.srcdoc = prepareReport(html);
    currentHtml = html;
  }
  baseUrl = base;
  hasReport = true;
  frame.hidden = false;
  updateControls();
}

function showFresh(html: string, url: string): void {
  showReport(html, url);
  fetchedAt = Date.now();
  statusText.textContent = `更新于 ${formatTime(fetchedAt)}`;
  void writeCache({ url, html, fetchedAt });
}

function onFrameClick(event: Event): void {
  const anchor = (event.target as Element).closest('a');
  if (!anchor) return;
  event.preventDefault();
  const url = externalUrl(anchor, baseUrl);
  if (url) void Browser.open({ url });
}

async function refresh(): Promise<void> {
  if (!reportUrl || refreshing || sharing) return;
  const url = reportUrl;
  refreshing = true;
  updateControls();
  statusText.textContent = '正在更新…';
  try {
    const html = await fetchReport(url);
    if (url === reportUrl) showFresh(html, url);
  } catch (error) {
    if (url !== reportUrl) return;
    statusText.textContent = fetchedAt
      ? `${messageOf(error)}，当前为 ${formatTime(fetchedAt)} 的内容`
      : messageOf(error);
  } finally {
    refreshing = false;
    updateControls();
  }
}

async function saveSource(event: Event): Promise<void> {
  event.preventDefault();
  setupError.textContent = '';
  saveButton.disabled = true;
  sampleButton.disabled = true;
  cancelButton.disabled = true;
  try {
    const url = normalizeReportUrl(urlInput.value);
    const html = await fetchReport(url);
    showFresh(html, url);
    reportUrl = url;
    closeSetup();
    await saveReportUrl(url);
  } catch (error) {
    setupError.textContent = messageOf(error);
  } finally {
    saveButton.disabled = false;
    sampleButton.disabled = false;
    cancelButton.disabled = false;
  }
}

async function share(): Promise<void> {
  const doc = frame.contentDocument;
  if (!doc || sharing) return;
  sharing = true;
  updateControls();
  const previous = statusText.textContent;
  try {
    const images = await captureReport(doc, (done, total) => {
      statusText.textContent = `正在生成图片 ${done}/${total}…`;
    });
    await shareImages(images);
    statusText.textContent = previous;
  } catch (error) {
    statusText.textContent = `分享失败：${messageOf(error)}`;
  } finally {
    sharing = false;
    updateControls();
  }
}

function showSample(): void {
  showReport(sampleHtml, SAMPLE_BASE);
  closeSetup();
  fetchedAt = 0;
  statusText.textContent = '示例报告，不是实时内容';
}

async function start(): Promise<void> {
  frame.addEventListener('load', () => {
    frame.contentDocument?.addEventListener('click', onFrameClick);
  });
  setup.addEventListener('submit', (event) => void saveSource(event));
  refreshButton.addEventListener('click', () => void refresh());
  shareButton.addEventListener('click', () => void share());
  settingsButton.addEventListener('click', openSetup);
  sampleButton.addEventListener('click', showSample);
  cancelButton.addEventListener('click', closeSetup);

  void App.addListener('backButton', () => {
    if (!setup.hidden && hasReport) closeSetup();
    else void App.minimizeApp();
  });
  void App.addListener('resume', () => {
    if (setup.hidden && Date.now() - fetchedAt > STALE_MS) void refresh();
  });

  reportUrl = await loadReportUrl();
  if (!reportUrl) {
    statusText.textContent = '尚未连接报告';
    openSetup();
    return;
  }

  const cached = await readCache(reportUrl);
  if (cached) {
    fetchedAt = cached.fetchedAt;
    showReport(cached.html, cached.url);
  }
  await refresh();
  if (!hasReport) openSetup();
}

void start();
