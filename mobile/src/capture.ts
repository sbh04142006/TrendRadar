import html2canvas from 'html2canvas';

// iOS 单张 canvas 上限约 1677 万像素，600px 宽、2 倍图时每段需低于约 6900px
const MAX_SEGMENT_HEIGHT = 4000;
const SCALE = 2;

export interface Segment {
  start: number;
  end: number;
}

/** 在不超过 maxHeight 的前提下，尽量沿 breakpoints（元素底边）切分。 */
export function splitSegments(breakpoints: number[], total: number, maxHeight: number): Segment[] {
  const points = breakpoints.filter((p) => p > 0 && p < total).sort((a, b) => a - b);
  const segments: Segment[] = [];
  let start = 0;
  while (total - start > maxHeight) {
    const limit = start + maxHeight;
    const end = points.filter((p) => p > start && p <= limit).at(-1) ?? limit;
    segments.push({ start, end });
    start = end;
  }
  segments.push({ start, end: total });
  return segments;
}

export async function captureReport(
  doc: Document,
  onProgress: (done: number, total: number) => void,
): Promise<string[]> {
  const container = doc.querySelector<HTMLElement>('.container');
  if (!container) throw new Error('没有可分享的报告');

  const top = container.getBoundingClientRect().top;
  const breakpoints = Array.from(
    container.querySelectorAll('.header, .news-item, .new-item, .rss-item'),
    (el) => Math.ceil(el.getBoundingClientRect().bottom - top),
  );
  const segments = splitSegments(breakpoints, container.offsetHeight, MAX_SEGMENT_HEIGHT);

  const images: string[] = [];
  for (const [index, { start, end }] of segments.entries()) {
    onProgress(index + 1, segments.length);
    const canvas = await html2canvas(container, {
      backgroundColor: '#ffffff',
      scale: SCALE,
      logging: false,
      useCORS: true,
      y: start,
      height: end - start,
    });
    images.push(canvas.toDataURL('image/png').split(',')[1]);
    // 及时释放显存，避免 iOS 在多张大图时回收 WebView
    canvas.width = 0;
    canvas.height = 0;
  }
  return images;
}
