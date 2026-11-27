let lockCount = 0;
let previousOverflow = '';
let previousPaddingRight = '';
let previousScrollbarGutter = '';
let previousGutterWidth = '';
let gutterApplied = false;

function scrollbarWidth(): number {
  return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
}

function supportsScrollbarGutter(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('scrollbar-gutter', 'stable');
}

export function lockBody(): void {
  if (typeof document === 'undefined') return;
  if (lockCount++ !== 0) return;
  const body = document.body;
  const html = document.documentElement;
  const width = scrollbarWidth();
  previousOverflow = body.style.overflow;
  previousPaddingRight = body.style.paddingRight;
  previousScrollbarGutter = html.style.scrollbarGutter;
  /* 稳定槽位保住原滚动条宽度，固定导航与居中内容都不会位移 */
  if (width > 0 && supportsScrollbarGutter()) {
    previousGutterWidth = html.style.getPropertyValue('--k-scrollbar-gutter-width');
    html.style.setProperty('--k-scrollbar-gutter-width', `${width}px`);
    html.style.scrollbarGutter = 'stable';
    gutterApplied = true;
  }
  body.style.overflow = 'hidden';
  if (width > 0 && !gutterApplied) {
    /* 老浏览器退回内边距补偿，至少保住普通文档流宽度 */
    const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;
    body.style.paddingRight = `${padding + width}px`;
  }
}

export function unlockBody(): void {
  if (typeof document === 'undefined') return;
  if (lockCount === 0) return;
  lockCount -= 1;
  if (lockCount !== 0) return;
  const body = document.body;
  body.style.overflow = previousOverflow;
  body.style.paddingRight = previousPaddingRight;
  if (gutterApplied) {
    const html = document.documentElement;
    html.style.scrollbarGutter = previousScrollbarGutter;
    if (previousGutterWidth) html.style.setProperty('--k-scrollbar-gutter-width', previousGutterWidth);
    else html.style.removeProperty('--k-scrollbar-gutter-width');
    gutterApplied = false;
  }
  previousOverflow = '';
  previousPaddingRight = '';
  previousScrollbarGutter = '';
  previousGutterWidth = '';
}