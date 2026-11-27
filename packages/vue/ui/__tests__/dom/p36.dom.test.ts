import { afterEach, describe, expect, test, vi } from 'vitest';
import { lockBody, unlockBody } from '../../utils/scrollLock';

function stubWidths(inner: number, client: number) {
  Object.defineProperty(window, 'innerWidth', { value: inner, configurable: true });
  Object.defineProperty(document.documentElement, 'clientWidth', { value: client, configurable: true });
}

function stubGutterSupport(value: boolean) {
  vi.stubGlobal('CSS', { supports: vi.fn(() => value) });
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
  document.documentElement.style.scrollbarGutter = '';
});

describe('scrollLock', () => {
  test('支持 scrollbar-gutter 时用稳定槽位，不改 body 内边距', () => {
    stubWidths(1000, 985);
    stubGutterSupport(true);
    document.body.style.paddingRight = '3px';

    lockBody();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.scrollbarGutter).toBe('stable');
    expect(document.documentElement.style.getPropertyValue('--k-scrollbar-gutter-width')).toBe('15px');
    expect(document.body.style.paddingRight).toBe('3px');

    unlockBody();
    expect(document.body.style.overflow).toBe('');
    expect(document.documentElement.style.scrollbarGutter).toBe('');
    expect(document.documentElement.style.getPropertyValue('--k-scrollbar-gutter-width')).toBe('');
    expect(document.body.style.paddingRight).toBe('3px');
  });

  test('不支持 scrollbar-gutter 时退回内边距补偿，嵌套计数后恢复原值', () => {
    stubWidths(1000, 985);
    stubGutterSupport(false);
    document.body.style.paddingRight = '3px';

    lockBody();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.scrollbarGutter).toBe('');
    expect(document.body.style.paddingRight).toBe('18px');

    lockBody();
    unlockBody();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('18px');

    unlockBody();
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.paddingRight).toBe('3px');
  });

  test('无经典滚动条时不补偿', () => {
    stubWidths(1000, 1000);
    stubGutterSupport(true);

    lockBody();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.scrollbarGutter).toBe('');
    expect(document.body.style.paddingRight).toBe('');

    unlockBody();
    expect(document.body.style.overflow).toBe('');
  });
});