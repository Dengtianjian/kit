import type { ComputedRef, InjectionKey } from 'vue';

export type KFloatButtonGroupPosition = 'right-bottom' | 'left-bottom' | 'right-top' | 'left-top';

export interface KFloatButtonGroupContext {
  position: ComputedRef<KFloatButtonGroupPosition>;
}

export const K_FLOAT_BUTTON_GROUP_KEY: InjectionKey<KFloatButtonGroupContext> = Symbol(
  'k-float-button-group',
);