import type { ComputedRef, InjectionKey } from 'vue';

export interface KListContext {
  size: ComputedRef<'sm' | 'md' | 'lg'>;
  split: ComputedRef<boolean>;
  bordered: ComputedRef<boolean>;
}

export const LIST_KEY: InjectionKey<KListContext> = Symbol('k-list');