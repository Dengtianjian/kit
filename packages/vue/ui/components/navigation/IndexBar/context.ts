import type { InjectionKey, Ref } from 'vue';

export type KIndexAnchorKey = string | number;

export interface KIndexBarContext {
  register: (index: KIndexAnchorKey, el: HTMLElement) => void;
  unregister: (el: HTMLElement) => void;
  active: Ref<string>;
}

export const INDEX_BAR_KEY: InjectionKey<KIndexBarContext> = Symbol('k-index-bar');