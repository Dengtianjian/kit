<template>
  <span
    data-part="root"
    class="k-kbd"
    :class="[`k-kbd--${size}`, `k-kbd--${variant}`, { 'is-disabled': disabled }, classNames?.root]"
    :style="styles?.root"
    role="group"
    :aria-label="ariaLabel || resolvedKeys.join(' + ')"
  >
    <template v-for="(key, index) in resolvedKeys" :key="`${key}-${index}`">
      <kbd
        data-part="key"
        class="k-kbd__key"
        :class="classNames?.key"
        :style="styles?.key"
      >{{ key }}</kbd>
      <span
        v-if="separator && index < resolvedKeys.length - 1"
        data-part="separator"
        class="k-kbd__separator"
        :class="classNames?.separator"
        :style="styles?.separator"
        aria-hidden="true"
      >{{ separator }}</span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KKbd' });

export type KKbdSize = 'sm' | 'md' | 'lg';
export type KKbdVariant = 'outline' | 'filled' | 'ghost';
type KbdPart = 'root' | 'key' | 'separator';

interface KKbdProps {
  value?: string;
  keys?: string[];
  size?: KKbdSize;
  variant?: KKbdVariant;
  separator?: string;
  disabled?: boolean;
  ariaLabel?: string;
  classNames?: Partial<Record<KbdPart, string>>;
  styles?: Partial<Record<KbdPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KKbdProps>(), {
  value: undefined,
  keys: undefined,
  size: 'md',
  variant: 'outline',
  separator: '+',
  disabled: false,
  ariaLabel: undefined,
});

const KEY_LABELS: Record<string, string> = {
  mod: '⌘',
  cmd: '⌘',
  command: '⌘',
  meta: '⌘',
  ctrl: 'Ctrl',
  control: 'Ctrl',
  alt: '⌥',
  option: '⌥',
  shift: '⇧',
  enter: '↵',
  return: '↵',
  esc: 'Esc',
  escape: 'Esc',
  backspace: '⌫',
  delete: 'Del',
  tab: '⇥',
  space: 'Space',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  pageup: 'PgUp',
  pagedown: 'PgDn',
  home: 'Home',
  end: 'End',
  plus: '+',
};

const isMac = computed(() =>
  typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent),
);

const resolvedKeys = computed(() => {
  const raw = props.keys?.length
    ? props.keys
    : (props.value ?? '').split(/\s*\+\s*/).filter(Boolean);
  return raw.map(key => {
    const normalized = key.trim().toLowerCase();
    if (normalized === 'mod') return isMac.value ? '⌘' : 'Ctrl';
    if (normalized === 'alt' || normalized === 'option') return isMac.value ? '⌥' : 'Alt';
    if (normalized === 'shift') return isMac.value ? '⇧' : 'Shift';
    return KEY_LABELS[normalized] ?? key;
  });
});
</script>

<style>
.k-kbd {
  --k-kbd-key-size: 22px;
  --k-kbd-font-size: var(--k-font-size-sm);
  --k-kbd-key-padding: 0 6px;
  --k-kbd-key-bg: var(--k-color-fill-quaternary);
  --k-kbd-key-border: var(--k-color-border-secondary);
  --k-kbd-key-color: var(--k-color-text-secondary);
  --k-kbd-key-shadow: 0 1px 0 var(--k-color-border-secondary);
  --k-kbd-gap: 4px;

  display: inline-flex;
  align-items: center;
  gap: var(--k-kbd-gap);
  color: var(--k-kbd-key-color);
  font-family: var(--k-font-family);
  font-size: var(--k-kbd-font-size);
  vertical-align: middle;
}
.k-kbd--sm {
  --k-kbd-key-size: 18px;
  --k-kbd-font-size: 11px;
  --k-kbd-key-padding: 0 4px;
  --k-kbd-gap: 3px;
}
.k-kbd--lg {
  --k-kbd-key-size: 26px;
  --k-kbd-font-size: var(--k-font-size);
  --k-kbd-key-padding: 0 8px;
}
.k-kbd__key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--k-kbd-key-size);
  height: var(--k-kbd-key-size);
  padding: var(--k-kbd-key-padding);
  border: 1px solid var(--k-kbd-key-border);
  border-radius: var(--k-border-radius-sm);
  background: var(--k-kbd-key-bg);
  color: var(--k-kbd-key-color);
  box-shadow: var(--k-kbd-key-shadow);
  font-family: var(--k-font-family);
  font-size: inherit;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
}
.k-kbd--filled .k-kbd__key {
  border-color: transparent;
  background: var(--k-color-fill);
  box-shadow: none;
}
.k-kbd--ghost .k-kbd__key {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
}
.k-kbd__separator {
  color: var(--k-color-text-tertiary);
  font-size: 0.92em;
  line-height: 1;
}
.k-kbd.is-disabled {
  opacity: 0.5;
}
</style>