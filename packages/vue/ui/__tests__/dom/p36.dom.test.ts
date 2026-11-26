import { afterEach, describe, expect, test } from 'vitest';
import { lockBody, unlockBody } from '../../utils/scrollLock';

function stubWidths(inner: number, client: number) {
  Object.defineProperty(window, 'innerWidth', { value: inner, configurable: true });
  Object.defineProperty(document.documentElement, 'clientWidth', { value: client, configurable: true });
}

afterEach(() => {
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
  stubWidths(1024, 1024);
});

describe('scrollLock', () => {
  test('锁定时补偿滚动条宽度，嵌套计数后恢复原值', () => {
    stubWidths(1000, 985);
    document.body.style.paddingRight = '3px';

    lockBody();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('18px');

    lockBody();
    unlockBody();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('18px');

    unlockBody();
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.paddingRight).toBe('3px');
  });

  test('无经典滚动条时不加内边距', () => {
    stubWidths(1000, 1000);
    lockBody();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('');
    unlockBody();
    expect(document.body.style.overflow).toBe('');
  });
});