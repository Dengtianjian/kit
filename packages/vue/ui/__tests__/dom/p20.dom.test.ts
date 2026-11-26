import { describe, expect, test } from 'vitest';
import { createMessageService } from '../../components/feedback/Message/service';

describe('message.promise', () => {
  test('shows loading then updates to success with the resolved value', async () => {
    const svc = createMessageService();
    const task = Promise.resolve('42 条');
    const result = svc.api.promise(task, { loading: '同步中…', success: '同步完成' });

    expect(svc.items.value).toHaveLength(1);
    expect(svc.items.value[0]).toMatchObject({ type: 'loading', content: '同步中…', duration: 0 });

    await expect(result).resolves.toBe('42 条');
    expect(svc.items.value).toHaveLength(1);
    expect(svc.items.value[0]).toMatchObject({ type: 'success', content: '同步完成', duration: 3 });
  });

  test('updates to error and rethrows the original error', async () => {
    const svc = createMessageService();
    const error = new Error('boom');
    const task = Promise.reject(error);
    const result = svc.api.promise(task, {
      loading: '提交中…',
      error: (e) => `失败：${(e as Error).message}`,
      duration: 5,
    });

    await expect(result).rejects.toBe(error);
    expect(svc.items.value[0]).toMatchObject({ type: 'error', content: '失败：boom', duration: 5 });
  });

  test('accepts a task factory and custom key', async () => {
    const svc = createMessageService();
    const result = svc.api.promise(() => Promise.resolve(7), { key: 'sync', success: '完成' });

    await expect(result).resolves.toBe(7);
    expect(svc.items.value[0].key).toBe('sync');
    expect(svc.items.value[0]).toMatchObject({ type: 'success', content: '完成' });
  });

  test('falls back to default loading/success texts', async () => {
    const svc = createMessageService();
    const result = svc.api.promise(Promise.resolve(null));

    expect(svc.items.value[0]).toMatchObject({ type: 'loading', content: '加载中…' });
    await result;
    expect(svc.items.value[0]).toMatchObject({ type: 'success', content: '操作成功' });
  });
});