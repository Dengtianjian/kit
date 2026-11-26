let lockCount = 0;
let previousOverflow = '';
let previousPaddingRight = '';

function scrollbarWidth(): number {
  return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
}

export function lockBody(): void {
  if (typeof document === 'undefined') return;
  if (lockCount++ !== 0) return;
  const body = document.body;
  const width = scrollbarWidth();
  previousOverflow = body.style.overflow;
  previousPaddingRight = body.style.paddingRight;
  body.style.overflow = 'hidden';
  /* 隐藏滚动条后内容会变宽，补回同等内边距，避免页面左右抖动 */
  if (width > 0) {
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
  previousOverflow = '';
  previousPaddingRight = '';
}