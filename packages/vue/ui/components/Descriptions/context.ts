import type { ComputedRef, InjectionKey } from 'vue';

export interface KDescriptionsContext {
  columns: ComputedRef<number>;
  bordered: ComputedRef<boolean>;
  layout: ComputedRef<'horizontal' | 'vertical'>;
  colon: ComputedRef<boolean>;
  labelWidth: ComputedRef<number | string | undefined>;
  size: ComputedRef<'sm' | 'md' | 'lg'>;
}

export const DESCRIPTIONS_KEY: InjectionKey<KDescriptionsContext> = Symbol('k-descriptions');