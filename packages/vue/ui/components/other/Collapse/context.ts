import type { ComputedRef, InjectionKey } from 'vue';

export type KCollapseKey = string | number;

export interface KCollapseContext {
  activeKeys: ComputedRef<KCollapseKey[]>;
  accordion: ComputedRef<boolean>;
  bordered: ComputedRef<boolean>;
  ghost: ComputedRef<boolean>;
  size: ComputedRef<'sm' | 'md' | 'lg'>;
  iconPosition: ComputedRef<'start' | 'end'>;
  destroyOnHide: ComputedRef<boolean>;
  toggle: (key: KCollapseKey, event: MouseEvent) => void;
}

export const COLLAPSE_KEY: InjectionKey<KCollapseContext> = Symbol('k-collapse');